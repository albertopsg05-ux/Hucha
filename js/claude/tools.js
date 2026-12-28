// Acciones que Claude puede hacer en la app. Todo se comprueba aquí antes de guardarlo.
import { getState, saveMonthBudget, saveTransaction } from '../data/store.js';
import { formatMoney, formatMonth } from '../format.js';
import {
  accountsWithBalance, MAIN_ACCOUNT_ID, overdrawnCard, withAccount,
} from '../logic/accounts.js';
import { addDays, monthOf, monthsBetween, toISODate } from '../logic/dates.js';
import { exceedsMaxBalance, MAX_AMOUNT } from '../logic/limits.js';
import { netTotal } from '../logic/summary.js';
import { buildSnapshot } from './prompt.js';

const MAX_TRANSACTIONS = 30;

const today = () => toISODate(new Date());

function toCents(euros, { allowZero }) {
  const cents = Math.round(euros * 100);
  const isValid = typeof euros === 'number' && cents <= MAX_AMOUNT && (allowZero ? cents >= 0 : cents > 0);
  if (!isValid) throw new Error(`Importe no válido: ${euros}. El máximo es ${formatMoney(MAX_AMOUNT)}`);
  return cents;
}

function checkDate(date) {
  const { startDate } = getState().settings;
  // addDays(…, 0) normaliza la fecha: si no coincide, el día no existe
  const isReal = /^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(Date.parse(date)) && addDays(date, 0) === date;
  if (!isReal || date < startDate || date > today()) {
    throw new Error(`Fecha fuera de rango: tiene que ir de ${startDate} a ${today()}`);
  }
  return date;
}

function checkAccount(accountId) {
  const account = accountsWithBalance(getState()).find(({ id }) => id === accountId);
  if (!account) throw new Error(`No existe la cuenta ${accountId}`);
  return account.id;
}

function checkCards(transactions) {
  const card = overdrawnCard(getState(), transactions);
  if (card) throw new Error(`La tarjeta «${card.name}» solo tiene ${formatMoney(card.balance)}. Pregunta si la ha recargado antes`);
}

function toTransaction({ concept_id: conceptId, amount, date, note = '', account_id: accountId = MAIN_ACCOUNT_ID }, index) {
  const concept = getState().concepts.find(({ id }) => id === conceptId);
  if (!concept) throw new Error(`No existe el concepto ${conceptId}`);
  return withAccount({
    id: crypto.randomUUID(),
    type: concept.type,
    amount: toCents(amount, { allowZero: false }),
    conceptId,
    date: checkDate(date),
    note: String(note).trim().slice(0, 80),
    createdAt: Date.now() + index,
  }, checkAccount(accountId));
}

// onTransactions y onPlanChange avisan a la pantalla de lo que se ha guardado
export function buildTools(betaTool, { onTransactions, onPlanChange }) {
  const hasSeveralAccounts = accountsWithBalance(getState()).length > 1;
  const accountProperty = {
    account_id: { type: 'string', description: 'id de una cuenta de la lista «cuentas». Sin él, la principal' },
  };
  return [
    betaTool({
      name: 'add_transactions',
      description: 'Apunta uno o varios gastos o ingresos ya realizados. El concepto decide si es gasto o ingreso. Devuelve los datos recalculados.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        required: ['transactions'],
        properties: {
          transactions: {
            type: 'array',
            items: {
              type: 'object',
              additionalProperties: false,
              required: ['concept_id', 'amount', 'date'],
              properties: {
                concept_id: { type: 'string', description: 'id de un concepto de la lista «conceptos»' },
                amount: { type: 'number', description: 'Euros, siempre positivo' },
                date: { type: 'string', description: 'AAAA-MM-DD, nunca futura' },
                note: { type: 'string', description: 'Descripción corta, por ejemplo «Cena con amigos»' },
                ...(hasSeveralAccounts && accountProperty),
              },
            },
          },
        },
      },
      run: async ({ transactions: items }) => {
        if (!Array.isArray(items) || items.length === 0 || items.length > MAX_TRANSACTIONS) {
          throw new Error(`Hay que enviar entre 1 y ${MAX_TRANSACTIONS} movimientos`);
        }
        // Se comprueban todos antes de guardar el primero
        const transactions = items.map(toTransaction);
        if (exceedsMaxBalance(getState(), { type: 'income', amount: netTotal(transactions) })) {
          throw new Error(`El saldo pasaría de ${formatMoney(MAX_AMOUNT)}, que es el máximo`);
        }
        checkCards(transactions);
        for (const transaction of transactions) await saveTransaction(transaction);
        onTransactions(transactions.map(({ id }) => id));
        return buildSnapshot(today());
      },
    }),
    betaTool({
      name: 'set_month_budget',
      description: 'Fija cuánto se puede gastar en un mes, o lo devuelve al reparto automático con amount null. Los demás meses se reajustan. Devuelve los datos recalculados.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        required: ['month', 'amount'],
        properties: {
          month: { type: 'string', description: 'AAAA-MM, desde el mes actual hasta el de la meta' },
          amount: { type: ['number', 'null'], description: 'Euros, o null para automático' },
        },
      },
      run: async ({ month, amount }) => {
        const planMonths = monthsBetween(monthOf(today()), monthOf(getState().settings.goalDate));
        if (!planMonths.includes(month)) throw new Error(`El mes ${month} no está en el plan`);
        const cents = amount === null ? null : toCents(amount, { allowZero: true });
        await saveMonthBudget(month, cents);
        onPlanChange(`${formatMonth(month)}: ${cents === null ? 'presupuesto automático' : `presupuesto de ${formatMoney(cents)}`}`);
        return buildSnapshot(today());
      },
    }),
    ...(hasSeveralAccounts ? [betaTool({
      name: 'transfer_money',
      description: 'Apunta dinero que ya ha pasado de una cuenta o tarjeta suya a otra, como la recarga de una prepago. No es un gasto ni un ingreso. Devuelve los datos recalculados.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        required: ['from_id', 'to_id', 'amount', 'date'],
        properties: {
          from_id: { type: 'string', description: 'id de la cuenta de la que sale' },
          to_id: { type: 'string', description: 'id de la cuenta a la que llega' },
          amount: { type: 'number', description: 'Euros, siempre positivo' },
          date: { type: 'string', description: 'AAAA-MM-DD, nunca futura' },
        },
      },
      run: async ({ from_id: fromId, to_id: toId, amount, date }) => {
        if (fromId === toId) throw new Error('Las dos cuentas son la misma');
        const transfer = {
          id: crypto.randomUUID(),
          type: 'transfer',
          amount: toCents(amount, { allowZero: false }),
          fromId: checkAccount(fromId),
          toId: checkAccount(toId),
          date: checkDate(date),
          note: '',
          createdAt: Date.now(),
        };
        checkCards([transfer]);
        await saveTransaction(transfer);
        onTransactions([transfer.id]);
        return buildSnapshot(today());
      },
    })] : []),
  ];
}
