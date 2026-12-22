// Inicio: un resumen de cada apartado. Cada panel lleva a su apartado.
import { getState, findConcept } from '../data/store.js';
import { PAY_CONCEPT_ID } from '../data/default-concepts.js';
import { escapeHtml, formatDate, formatDollars, formatLongDate, formatMoney, formatMonth } from '../format.js';
import { calculateBudget, currentBalance, pendingPayMonths } from '../logic/budget.js';
import { estimatedReplies, isCreditLow, remainingCredit } from '../logic/credit.js';
import { daysOf, monthOf, toISODate, weekdayOf } from '../logic/dates.js';
import { expensesByDay, groupExpensesByConcept, sortByNewest, totalExpenses } from '../logic/summary.js';
import { bar, emptyMessage, transactionList } from './components.js';
import { openTransactionForm } from './transaction-form.js';

const LATEST_COUNT = 3;
const TOP_CONCEPTS = 4;
const WEEKDAYS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

const view = document.querySelector('[data-view="home"]');

const setText = (selector, text) => { view.querySelector(selector).textContent = text; };
const setHtml = (selector, html) => { view.querySelector(selector).innerHTML = html; };

function renderBalance(state) {
  const balance = currentBalance(state);
  const { goalAmount, goalDate } = state.settings;
  setText('#home-balance', formatMoney(balance));
  setHtml('#home-goal-bar', bar(balance, goalAmount));
  setText('#home-goal', balance >= goalAmount
    ? `Ya tienes los ${formatMoney(goalAmount)} de tu meta.`
    : `Meta: ${formatMoney(goalAmount)} el ${formatDate(goalDate)}`);
}

function budgetHtml(plan) {
  if (!plan) return emptyMessage('Pon una nueva fecha para tu meta en Ajustes.');
  const isOverspent = plan.remaining < 0;
  const status = plan.shortfall > 0
    ? `Faltarían ${formatMoney(plan.shortfall)} para la meta.`
    : `Has gastado ${formatMoney(plan.spent)} de ${formatMoney(plan.budget)}.`;
  return `
    <p>${isOverspent ? 'Te has pasado' : 'Te quedan'} este mes</p>
    <p class="medium-figure">${formatMoney(Math.abs(plan.remaining))}</p>
    <div class="text-brand-ink">${bar(plan.spent, plan.budget)}</div>
    <p class="mt-2 text-sm text-muted">${status}</p>`;
}

const upcomingRow = (label, detail) => `
  <li class="flex items-center justify-between gap-3 border-t border-line py-2.5 first:border-t-0">
    <span>${label}</span><span class="text-right text-sm text-muted tabular-nums">${detail}</span>
  </li>`;

function upcomingHtml(state, plan, today) {
  const { payDay, monthlyPay, refuelCost } = state.settings;
  const [nextPayMonth] = pendingPayMonths(state, today);
  const rows = [];

  if (nextPayMonth) {
    const payDate = `${nextPayMonth}-${String(payDay).padStart(2, '0')}`;
    rows.push(payDate <= today
      ? upcomingRow('¿Te ha llegado la paga?', '<button type="button" class="button-primary" id="record-pay">Apuntarla</button>')
      : upcomingRow('Paga', `${formatDate(payDate)}<br>+${formatMoney(monthlyPay)}`));
  }
  if (plan?.refuels.length > 0) {
    rows.push(upcomingRow('Repostar', `${formatDate(plan.refuels[0])}<br>−${formatMoney(refuelCost)}`));
  }
  if (state.credit && isCreditLow(state.credit)) {
    rows.push(upcomingRow('Queda poco crédito para Claude', formatDollars(remainingCredit(state.credit))));
  }
  return rows.length > 0 ? `<ul>${rows.join('')}</ul>` : emptyMessage('No hay nada previsto.');
}

function calendarDay(date, spent, today) {
  const styles = ['calendar-day'];
  if (spent) styles.push('calendar-day-spent');
  if (date === today) styles.push('calendar-day-today');
  // En la casilla solo caben euros enteros; el importe exacto está en Meses
  const amount = spent ? `<span class="calendar-amount">${Math.max(1, Math.round(spent / 100))} €</span>` : '';
  return `<li class="${styles.join(' ')}"><span>${Number(date.slice(8))}</span>${amount}</li>`;
}

function calendarHtml(transactions, today) {
  const days = daysOf(monthOf(today));
  const spentByDay = expensesByDay(transactions);
  const gaps = '<li aria-hidden="true"></li>'.repeat(weekdayOf(days[0]));
  return `
    <div class="calendar text-center text-sm text-muted" aria-hidden="true">${WEEKDAYS.map((day) => `<span>${day}</span>`).join('')}</div>
    <ol class="calendar mt-1">${gaps}${days.map((date) => calendarDay(date, spentByDay.get(date), today)).join('')}</ol>`;
}

function conceptsHtml(monthTransactions) {
  const groups = groupExpensesByConcept(monthTransactions);
  if (groups.length === 0) return emptyMessage('Este mes todavía no has gastado nada.');
  const highest = groups[0].total;
  const hidden = groups.length - TOP_CONCEPTS;
  return groups.slice(0, TOP_CONCEPTS).map(({ conceptId, total }) => `
    <div class="mt-3 first:mt-0">
      <p class="flex justify-between gap-3">
        <span class="truncate">${escapeHtml(findConcept(conceptId).name)}</span>
        <span class="font-medium whitespace-nowrap tabular-nums">${formatMoney(total)}</span>
      </p>
      <div class="text-brand-ink">${bar(total, highest)}</div>
    </div>`).join('')
    + (hidden > 0 ? `<p class="mt-3 text-sm text-muted">y ${hidden} más</p>` : '');
}

function latestHtml(transactions) {
  if (transactions.length === 0) return emptyMessage('Pulsa «Añadir» para apuntar el primero.');
  const hidden = transactions.length - LATEST_COUNT;
  return transactionList(sortByNewest(transactions).slice(0, LATEST_COUNT))
    + (hidden > 0 ? `<p class="border-t border-line pt-3 text-sm text-muted">y ${hidden} más en la cuenta</p>` : '');
}

function claudeHtml({ apiKey, credit }) {
  if (!apiKey) return emptyMessage('Guarda tu clave para contarme tus gastos.');
  if (!credit) return emptyMessage('Escribe tu saldo de la API y llevaré la cuenta de lo que queda.');
  const replies = estimatedReplies(credit);
  return `
    <p>Crédito que queda</p>
    <p class="medium-figure">${formatDollars(remainingCredit(credit))}</p>
    <div class="text-brand-ink">${bar(remainingCredit(credit), credit.balance)}</div>
    ${replies === null ? '' : `<p class="mt-2 text-sm text-muted">Para unos ${replies} mensajes más.</p>`}`;
}

export function renderHome() {
  const state = getState();
  const today = toISODate(new Date());
  const plan = calculateBudget(state, today);
  const monthTransactions = state.transactions.filter(({ date }) => monthOf(date) === monthOf(today));

  setText('#home-date', formatLongDate(today));
  renderBalance(state);
  setHtml('#home-budget', budgetHtml(plan));
  setHtml('#home-upcoming', upcomingHtml(state, plan, today));
  setText('#home-month', formatMonth(monthOf(today)));
  setText('#home-month-total', formatMoney(totalExpenses(monthTransactions)));
  setHtml('#home-calendar', calendarHtml(monthTransactions, today));
  setHtml('#home-concepts', conceptsHtml(monthTransactions));
  setHtml('#home-latest', latestHtml(state.transactions));
  setHtml('#home-claude', claudeHtml(state));
}

export function startHome() {
  view.querySelector('#home-upcoming').addEventListener('click', ({ target }) => {
    if (target.id !== 'record-pay') return;
    openTransactionForm({ type: 'income', conceptId: PAY_CONCEPT_ID, amount: getState().settings.monthlyPay });
  });
}
