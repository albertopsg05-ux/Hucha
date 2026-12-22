// Inicio: un resumen de cada apartado en una sola pantalla. Cada panel lleva a su apartado.
import { getState, findConcept } from '../data/store.js';
import { PAY_CONCEPT_ID, SALARY_CONCEPT_ID } from '../data/default-concepts.js';
import { escapeHtml, formatDate, formatLongDate, formatMoney, formatMonth } from '../format.js';
import { calculateBudget, currentBalance } from '../logic/budget.js';
import { monthOf, toISODate } from '../logic/dates.js';
import { fixedIncomes, pendingIncomes } from '../logic/incomes.js';
import { groupExpensesByConcept, sortByNewest, totalExpenses } from '../logic/summary.js';
import { calendarHtml } from './calendar.js';
import { bar, emptyMessage } from './components.js';
import { openTransactionForm } from './transaction-form.js';

const LATEST_COUNT = 3;
const TOP_CONCEPTS = 3;
const UPCOMING_COUNT = 2;
const INCOME_QUESTIONS = {
  [PAY_CONCEPT_ID]: '¿Te ha llegado la paga?',
  [SALARY_CONCEPT_ID]: '¿Has cobrado el sueldo?',
};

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
    : `${formatMoney(plan.spent)} de ${formatMoney(plan.budget)}`;
  return `
    <p>${isOverspent ? 'Te has pasado' : 'Te quedan'}</p>
    <p class="medium-figure">${formatMoney(Math.abs(plan.remaining))}</p>
    <div class="text-brand-ink">${bar(plan.spent, plan.budget)}</div>
    <p class="mt-1 text-muted">${status}</p>`;
}

const panelRow = (label, amount) => `
  <p class="panel-row">
    <span class="min-w-0 truncate">${label}</span><span class="font-medium whitespace-nowrap tabular-nums">${amount}</span>
  </p>`;

const upcomingRow = (label, date, amount) => `
  ${panelRow(label, amount)}<p class="mb-1 text-muted tabular-nums">${formatDate(date)}</p>`;

function upcomingHtml(state, plan, today) {
  const incomes = pendingIncomes(state, today);
  if (incomes[0]?.date <= today) {
    const { conceptId } = incomes[0];
    return `<p>${INCOME_QUESTIONS[conceptId]}</p>
      <button type="button" class="button-primary mt-2 w-full" data-record-income="${conceptId}">Apuntar</button>`;
  }

  const refuels = (plan?.refuels ?? []).map((date) => ({
    label: 'Repostar', date, amount: `−${formatMoney(state.settings.refuelCost)}`,
  }));
  const expected = incomes.map(({ conceptId, amount, date }) => ({
    label: findConcept(conceptId).name, date, amount: `+${formatMoney(amount)}`,
  }));
  return [...expected, ...refuels]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, UPCOMING_COUNT)
    .map(({ label, date, amount }) => upcomingRow(label, date, amount))
    .join('') || emptyMessage('No hay nada previsto.');
}

function conceptsHtml(monthTransactions) {
  const rows = groupExpensesByConcept(monthTransactions).slice(0, TOP_CONCEPTS)
    .map(({ conceptId, total }) => panelRow(escapeHtml(findConcept(conceptId).name), formatMoney(total)));
  return rows.join('') || emptyMessage('Sin gastos este mes.');
}

function latestHtml(transactions) {
  const rows = sortByNewest(transactions).slice(0, LATEST_COUNT).map(({ type, amount, conceptId, note }) => (
    panelRow(escapeHtml(note || findConcept(conceptId).name), `${type === 'expense' ? '−' : '+'}${formatMoney(amount)}`)
  ));
  return rows.join('') || emptyMessage('Pulsa «Añadir».');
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
  setHtml('#home-calendar', calendarHtml({ month: monthOf(today), transactions: monthTransactions, today }));
  setHtml('#home-concepts', conceptsHtml(monthTransactions));
  setHtml('#home-latest', latestHtml(state.transactions));
}

export function startHome() {
  view.querySelector('#home-upcoming').addEventListener('click', ({ target }) => {
    const conceptId = target.dataset.recordIncome;
    if (!conceptId) return;
    const { amount } = fixedIncomes(getState().settings).find((income) => income.conceptId === conceptId);
    openTransactionForm({ type: 'income', conceptId, amount });
  });
}
