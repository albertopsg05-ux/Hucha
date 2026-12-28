// Trozos de HTML que comparten varias pantallas.
import { findConcept, getState } from '../data/store.js';
import { escapeHtml, formatDate, formatLongDate, formatMoney } from '../format.js';
import { accountsWithBalance, isTransfer } from '../logic/accounts.js';
import { addDays, toISODate } from '../logic/dates.js';
import { iconStyle } from '../logic/icon-style.js';
import { conceptIcon } from './concept-icons.js';

// Señal de que la tarjeta abre un apartado
export const CHEVRON = '<svg class="chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="m9.500 6 6 6-6 6"/></svg>';

export const emptyMessage = (text) => `<p class="text-muted">${text}</p>`;

// "Hoy", "Ayer" o la fecha
function relativeDate(date, format) {
  const today = toISODate(new Date());
  if (date === today) return 'Hoy';
  return date === addDays(today, -1) ? 'Ayer' : format(date);
}

// Con varias cuentas se dice cuál es, salvo si es la principal
function accountText(accountId) {
  const account = accountId && accountsWithBalance(getState()).find(({ id }) => id === accountId);
  return account ? ` · ${account.name}` : '';
}

function transferRow({ id, amount, fromId, toId }, details) {
  const { accounts, mainAccount } = getState().settings;
  const nameOf = (accountId) => (accounts.find((account) => account.id === accountId) ?? mainAccount).name;
  return `
    <button type="button" class="list-row" data-transaction-id="${id}">
      ${conceptIcon('transfer')}
      <span class="min-w-0 flex-1">
        <span class="block truncate font-medium">${escapeHtml(`De ${nameOf(fromId)} a ${nameOf(toId)}`)}</span>
        <span class="block truncate text-sm text-muted">${details}</span>
      </span>
      <span class="font-semibold whitespace-nowrap text-muted tabular-nums">${formatMoney(amount)}</span>
    </button>`;
}

function rowHtml({ id, type, amount, conceptId, note, fixedId, accountId }, details) {
  const sign = type === 'expense' ? '−' : '+';
  return `
    <button type="button" class="list-row" data-transaction-id="${id}">
      ${conceptIcon(conceptId, iconStyle(getState().settings, { fixedId, conceptId }))}
      <span class="min-w-0 flex-1">
        <span class="block truncate font-medium">${escapeHtml(note || findConcept(conceptId).name)}</span>
        <span class="block truncate text-sm text-muted">${escapeHtml(details + accountText(accountId))}</span>
      </span>
      <span class="font-semibold whitespace-nowrap tabular-nums ${type === 'income' ? 'text-accent' : ''}">${sign}${formatMoney(amount)}</span>
    </button>`;
}

export const transactionList = (transactions) => transactions.map((transaction) => {
  const date = relativeDate(transaction.date, formatDate);
  if (isTransfer(transaction)) return transferRow(transaction, `Traspaso, ${date.toLowerCase()}`);
  return rowHtml(transaction, transaction.note ? `${findConcept(transaction.conceptId).name}, ${date.toLowerCase()}` : date);
}).join('');

// Movimientos ya ordenados, con un título para cada día
export function transactionsByDay(transactions) {
  const days = Map.groupBy(transactions, ({ date }) => date);
  return [...days].map(([date, items]) => `
    <h3 class="day-title">${relativeDate(date, formatLongDate)}</h3>${items.map((item) => (
    isTransfer(item) ? transferRow(item, 'Traspaso') : rowHtml(item, item.note ? findConcept(item.conceptId).name : (item.type === 'expense' ? 'Gasto' : 'Ingreso'))
  )).join('')}`).join('');
}

// Barra de proporción. Es decorativa: la cifra siempre aparece escrita al lado.
export function bar(value, max) {
  const percentage = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  // Es un SVG porque la política de seguridad no admite atributos style
  return `
    <svg class="bar" aria-hidden="true"><rect width="${percentage}%" height="100%" rx="4" fill="currentColor"/></svg>`;
}

const STACKS = 7;
const COINS = (STACKS * (STACKS + 1)) / 2;

// La meta dibujada como el logo: pilas de monedas que se llenan al ahorrar. Son doradas y la última es blanca.
export function coins(value, max) {
  const filled = max > 0 ? Math.round(COINS * Math.min(1, Math.max(0, value / max))) : COINS;
  const heights = Array.from({ length: STACKS }, (_, stack) => stack + 1);
  const all = heights.flatMap((height, stack) => Array.from({ length: height }, (_, level) => ({ stack, level })));
  return `
    <svg class="coins" viewBox="0 0 123 68" aria-hidden="true">${all.map(({ stack, level }, index) => {
    const style = index >= filled ? 'coin-empty' : (index === filled - 1 ? 'coin-last' : 'coin');
    return `<rect class="${style}" x="${stack * 18}" y="${60 - level * 10}" width="15" height="7.5" rx="3.7"/>`;
  }).join('')}</svg>`;
}
