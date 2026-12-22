// Módulo Presupuesto: lo que se puede gastar este mes y el plan de los siguientes.
import { getState } from '../data/store.js';
import { HAS_CLAUDE, HAS_VEHICLE } from '../edition.js';
import { formatDate, formatMoney, formatMonth, formatShortMonth } from '../format.js';
import { calculateBudget } from '../logic/budget.js';
import { spendingLimit } from '../logic/spending-limit.js';
import { totalAmount } from '../logic/summary.js';
import { toISODate } from '../logic/dates.js';
import { bar, emptyMessage } from './components.js';
import { conceptIcon } from './concept-icons.js';
import { openFixedForm } from './fixed-form.js';
import { openMonthBudgetForm } from './month-budget-form.js';

const container = document.querySelector('#budget-content');

function statusText({ remaining, shortfall }, { goalAmount }) {
  if (shortfall > 0) return `Con este plan te faltarían ${formatMoney(shortfall)} para llegar a ${formatMoney(goalAmount)}.`;
  if (remaining < 0) return 'Te has pasado este mes. Los siguientes ya se han reajustado para llegar a la meta.';
  return `Si no te pasas, llegas a tu meta de ${formatMoney(goalAmount)}.`;
}

function fuelText({ refuels }) {
  if (refuels.length === 0) return 'Ningún repostaje antes de la meta';
  const count = refuels.length === 1 ? '1 repostaje' : `${refuels.length} repostajes`;
  return `Para ${count}. El próximo, el ${formatDate(refuels[0])}`;
}

// Lo que tiene su propia reserva y no cuenta en el presupuesto del mes
const RESERVED_NAMES = ['gastos fijos', HAS_VEHICLE && 'combustible', HAS_CLAUDE && 'Claude'].filter(Boolean);
const EXCEPTION_TEXT = `sin contar ${new Intl.ListFormat('es', { type: 'disjunction' }).format(RESERVED_NAMES).replace(' o ', ' ni ')}`;

const reserveRow = (conceptId, name, details, amount) => `
  <div class="list-row">${conceptIcon(conceptId)}
    <span class="min-w-0 flex-1"><span class="block font-medium">${name}</span><span class="block text-sm text-muted">${details}</span></span>
    <span class="font-semibold whitespace-nowrap tabular-nums">${formatMoney(amount)}</span>
  </div>`;

function reservesHtml(plan, { fixedExpenses }) {
  const rows = [reserveRow('subscriptions', 'Gastos fijos', fixedExpenses.length > 0 ? 'Cada mes. Se apuntan solos' : 'Por ejemplo, una suscripción', totalAmount(fixedExpenses))];
  if (HAS_VEHICLE) rows.push(reserveRow('fuel', 'Combustible', fuelText(plan), plan.fuelReserve));
  if (HAS_CLAUDE) rows.push(reserveRow('claude', 'Claude', 'Hasta la meta', plan.claudeReserve));
  return `<section class="card"><h2 class="card-title">Dinero apartado<button type="button" class="link" id="edit-fixed">Gastos fijos</button></h2>${rows.join('')}</section>`;
}

function upcomingMonthsGrid(months) {
  const tiles = months.map(({ month, amount, isFixed }) => `
    <button type="button" class="month-tile ${isFixed ? 'month-tile-fixed' : ''}" data-month="${month}">
      <span class="block text-sm text-muted">${formatShortMonth(month)}</span>
      <span class="font-semibold tabular-nums">${formatMoney(amount)}</span>${isFixed ? '<span class="sr-only"> (fijado)</span>' : ''}
    </button>`).join('');
  return `<div class="grid grid-cols-3 gap-2">${tiles}</div>`;
}

const PERIOD_NAMES = { week: 'esta semana', day: 'hoy' };

function limitHtml({ period, limit, spent, remaining }, plan) {
  const monthName = formatMonth(plan.month).toLowerCase();
  const isMonthly = period === 'month';
  const monthText = `En ${monthName} te quedan ${formatMoney(Math.max(0, plan.remaining))} de ${formatMoney(plan.budget)}.`;
  return `
    <section class="card"><p class="text-muted">${remaining < 0 ? 'Te has pasado' : 'Te quedan'} ${isMonthly ? `en ${monthName}` : PERIOD_NAMES[period]}</p>
    <p class="big-figure">${formatMoney(Math.abs(remaining))}</p>
    <div class="text-progress">${bar(spent, limit)}</div>
    <p class="mt-3 text-sm text-muted">Has gastado ${formatMoney(spent)} de ${formatMoney(limit)}, ${EXCEPTION_TEXT}.${isMonthly ? '' : ` ${monthText}`}</p>`;
}

export function renderBudget() {
  const state = getState();
  const plan = calculateBudget(state, toISODate(new Date()));

  if (!plan) {
    container.innerHTML = emptyMessage('La fecha de tu meta ya ha pasado. Pon una nueva en Ajustes para calcular el presupuesto.');
    return;
  }

  container.innerHTML = `${limitHtml(spendingLimit(state, plan, toISODate(new Date())), plan)}
    <p class="mt-3 font-medium">${statusText(plan, state.settings)}</p>
    <button type="button" class="button mt-4 w-full" data-month="${plan.month}">${plan.isFixed ? 'Cambiar el presupuesto fijado' : 'Fijar el presupuesto de este mes'}</button></section>

    ${reservesHtml(plan, state.settings)}

    ${plan.upcomingMonths.length > 0 ? `<section class="card"><h2 class="card-title">Próximos meses</h2><p class="-mt-2 mb-3 text-sm text-muted">Toca un mes para fijarlo. Los fijados tienen el borde dorado.</p>${upcomingMonthsGrid(plan.upcomingMonths)}</section>` : ''}`;
}

export function startBudget() {
  container.addEventListener('click', ({ target }) => {
    const month = target.closest('[data-month]')?.dataset.month;
    if (month) openMonthBudgetForm(month);
    if (target.id === 'edit-fixed') openFixedForm();
  });
}
