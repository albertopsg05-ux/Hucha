// Inicio: un resumen de cada apartado en una sola pantalla. Cada panel lleva a su apartado.
import { getState, findConcept } from '../data/store.js';
import { PAY_CONCEPT_ID, SALARY_CONCEPT_ID } from '../data/default-concepts.js';
import { escapeHtml, formatDate, formatLongDate, formatMoney, formatMonth } from '../format.js';
import { calculateBudget, currentBalance } from '../logic/budget.js';
import { monthOf, toISODate } from '../logic/dates.js';
import { upcomingCharges } from '../logic/fixed-expenses.js';
import { iconStyle } from '../logic/icon-style.js';
import { fixedIncomes, pendingIncomes } from '../logic/incomes.js';
import { activePendingMoney } from '../logic/options.js';
import { overspentDays, spendingLimit } from '../logic/spending-limit.js';
import { groupExpensesByConcept, sortByNewest, totalAmount, totalExpenses } from '../logic/summary.js';
import { calendarHtml } from './calendar.js';
import { bar, CHEVRON, coins, emptyMessage, transactionList } from './components.js';
import { conceptIcon } from './concept-icons.js';
import { openFixedForm } from './fixed-form.js';
import { openIncomeStyleForm } from './income-style-form.js';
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
  const pendingMoney = activePendingMoney(state.settings);
  setText('#home-balance', formatMoney(balance));
  setText('#home-pending', pendingMoney.length > 0 ? `Te deben ${formatMoney(totalAmount(pendingMoney))}` : '');
  setHtml('#home-coins', coins(balance, goalAmount));
  setText('#home-goal', balance >= goalAmount
    ? `Ya tienes los ${formatMoney(goalAmount)} de tu meta.`
    : `Meta: ${formatMoney(goalAmount)} el ${formatDate(goalDate)}`);
}

const PERIOD_TEXTS = { month: '', week: ' esta semana', day: ' hoy' };

function budgetHtml(state, plan, today) {
  if (!plan) return emptyMessage('Pon una nueva fecha para tu meta en Ajustes.');
  const { period, limit, spent, remaining } = spendingLimit(state, plan, today);
  const isOverspent = remaining < 0;
  const status = plan.shortfall > 0
    ? `Faltarían ${formatMoney(plan.shortfall)} para la meta.`
    : `${formatMoney(spent)} de ${formatMoney(limit)}`;
  return `
    <span class="flex items-end justify-between gap-3">
      <span><span class="block text-muted">${isOverspent ? 'Te has pasado' : 'Te quedan'}${PERIOD_TEXTS[period] || ' este mes'}${CHEVRON}</span>
      <span class="medium-figure">${formatMoney(Math.abs(remaining))}</span></span>
      <span class="text-right text-sm text-muted tabular-nums">${status}</span>
    </span>
    <span class="text-progress">${bar(spent, limit)}</span>`;
}

// Con edit, la fila es un botón que abre lo que se puede cambiar
const upcomingRow = ({ conceptId, label, date, amount, style, edit }) => `
  <${edit ? `button type="button" ${edit}` : 'div'} class="list-row">${conceptIcon(conceptId, style)}
    <span class="min-w-0 flex-1"><span class="block truncate font-medium">${label}</span><span class="block text-sm text-muted tabular-nums">${formatDate(date)}</span></span>
    <span class="font-semibold whitespace-nowrap tabular-nums">${amount}</span>
  </${edit ? 'button' : 'div'}>`;

function upcomingHtml(state, plan, today) {
  const incomes = pendingIncomes(state, today);
  const { settings } = state;
  if (incomes[0]?.date <= today) {
    const { conceptId } = incomes[0];
    return `<div class="flex items-center gap-3.5">${conceptIcon(conceptId, iconStyle(settings, { conceptId }))}<p class="flex-1 font-medium">${INCOME_QUESTIONS[conceptId]}</p>
      <button type="button" class="button-primary" data-record-income="${conceptId}">Apuntar</button></div>`;
  }

  const refuels = (plan?.refuels ?? []).map((date) => ({
    conceptId: 'fuel', label: 'Repostar', date, amount: `−${formatMoney(settings.refuelCost)}`,
  }));
  const expected = incomes.map(({ conceptId, amount, date }) => ({
    conceptId,
    label: findConcept(conceptId).name,
    date,
    amount: `+${formatMoney(amount)}`,
    style: iconStyle(settings, { conceptId }),
    edit: `data-edit-income="${conceptId}"`,
  }));
  const charges = upcomingCharges(settings).map(({ id, name, amount, date, conceptId }) => ({
    conceptId,
    label: escapeHtml(name),
    date,
    amount: `−${formatMoney(amount)}`,
    style: iconStyle(settings, { fixedId: id }),
    edit: `data-edit-fixed="${id}"`,
  }));
  const rows = [...expected, ...refuels, ...charges]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, UPCOMING_COUNT)
    .map(upcomingRow)
    .join('');
  return `<h2 class="card-title">Próximamente</h2>${rows || emptyMessage('No hay nada previsto.')}`;
}

function conceptsHtml(monthTransactions) {
  const groups = groupExpensesByConcept(monthTransactions).slice(0, TOP_CONCEPTS);
  return groups.map(({ conceptId, total }) => `
    <span class="concept-row">${conceptIcon(conceptId)}
      <span class="min-w-0 flex-1">
        <span class="flex justify-between gap-3"><span class="min-w-0 truncate font-medium">${escapeHtml(findConcept(conceptId).name)}</span><span class="font-semibold whitespace-nowrap tabular-nums">${formatMoney(total)}</span></span>
        <span class="text-brand-ink">${bar(total, groups[0].total)}</span>
      </span>
    </span>`).join('') || emptyMessage('Sin gastos este mes.');
}

export function renderHome() {
  const state = getState();
  const today = toISODate(new Date());
  const plan = calculateBudget(state, today);
  const monthTransactions = state.transactions.filter(({ date }) => monthOf(date) === monthOf(today));

  setText('#home-date', formatLongDate(today));
  renderBalance(state);
  setHtml('#home-budget', budgetHtml(state, plan, today));
  setHtml('#home-upcoming', upcomingHtml(state, plan, today));
  setText('#home-month', formatMonth(monthOf(today)));
  setText('#home-month-total', formatMoney(totalExpenses(monthTransactions)));
  setHtml('#home-calendar', calendarHtml({
    month: monthOf(today), transactions: monthTransactions, overspent: overspentDays(state, monthOf(today), today), today,
  }));
  setHtml('#home-concepts', conceptsHtml(monthTransactions));
  setHtml('#home-latest', transactionList(sortByNewest(state.transactions).slice(0, LATEST_COUNT)) || emptyMessage('Pulsa el botón «+» para apuntar el primero.'));
}

export function startHome() {
  view.querySelector('#home-upcoming').addEventListener('click', ({ target }) => {
    const { editIncome, editFixed } = target.closest('.list-row')?.dataset ?? {};
    if (editIncome) openIncomeStyleForm(editIncome);
    if (editFixed) openFixedForm(editFixed);
    const conceptId = target.dataset.recordIncome;
    if (!conceptId) return;
    const { amount } = fixedIncomes(getState().settings).find((income) => income.conceptId === conceptId);
    openTransactionForm({ type: 'income', conceptId, amount });
  });
}
