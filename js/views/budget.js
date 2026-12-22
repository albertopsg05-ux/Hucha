// Módulo Presupuesto: lo que se puede gastar este mes y el plan de los siguientes.
import { getState } from '../data/store.js';
import { HAS_CLAUDE, HAS_VEHICLE } from '../edition.js';
import { formatDate, formatMoney, formatMonth, formatShortMonth } from '../format.js';
import { calculateBudget } from '../logic/budget.js';
import { spendingLimit } from '../logic/spending-limit.js';
import { totalAmount } from '../logic/summary.js';
import { toISODate } from '../logic/dates.js';
import { bar, emptyMessage } from './components.js';
import { openFixedForm } from './fixed-form.js';
import { openMonthBudgetForm } from './month-budget-form.js';

const container = document.querySelector('#budget-content');

function statusText({ remaining, shortfall }, { goalAmount }) {
  if (shortfall > 0) return `Con este plan te faltarían ${formatMoney(shortfall)} para llegar a ${formatMoney(goalAmount)}.`;
  if (remaining < 0) return 'Te has pasado este mes. Los siguientes ya se han reajustado para llegar a la meta.';
  return `Si no te pasas, llegas a tu meta de ${formatMoney(goalAmount)}.`;
}

function fuelText({ refuels, fuelReserve }) {
  if (refuels.length === 0) return 'No hay repostajes previstos antes de la meta.';
  const count = refuels.length === 1 ? '1 repostaje' : `${refuels.length} repostajes`;
  return `Combustible: ${formatMoney(fuelReserve)} para ${count}. El próximo, hacia el ${formatDate(refuels[0])}.`;
}

// Lo que tiene su propia reserva y no cuenta en el presupuesto del mes
const RESERVED_NAMES = ['gastos fijos', HAS_VEHICLE && 'combustible', HAS_CLAUDE && 'Claude'].filter(Boolean);
const EXCEPTION_TEXT = `sin contar ${new Intl.ListFormat('es', { type: 'disjunction' }).format(RESERVED_NAMES).replace(' o ', ' ni ')}`;

function fixedText({ fixedExpenses }) {
  if (fixedExpenses.length === 0) return 'Gastos fijos: ninguno. Añade los que pagas cada mes, como una suscripción.';
  return `Gastos fijos: ${formatMoney(totalAmount(fixedExpenses))} al mes. Se apuntan solos.`;
}

function reservesHtml(plan, settings) {
  const lines = [fixedText(settings)];
  if (HAS_VEHICLE) lines.push(fuelText(plan));
  if (HAS_CLAUDE) lines.push(`Claude: ${formatMoney(plan.claudeReserve)} hasta la meta.`);
  return `<div class="mt-1 flex items-center justify-between gap-3"><h2 class="section-title">Dinero apartado</h2>
    <button type="button" class="text-button text-sm" id="edit-fixed">Gastos fijos</button></div>${lines.map((line) => `<p class="text-sm text-muted">${line}</p>`).join('')}`;
}

function upcomingMonthsGrid(months) {
  const tiles = months.map(({ month, amount, isFixed }) => `
    <button type="button" class="month-tile ${isFixed ? 'month-tile-fixed' : ''}" data-month="${month}">
      <span class="block text-xs text-muted">${formatShortMonth(month)}</span>
      <span class="font-medium tabular-nums">${formatMoney(amount)}</span>${isFixed ? '<span class="sr-only"> (fijado)</span>' : ''}
    </button>`).join('');
  return `<div class="mt-2 grid grid-cols-4 gap-2">${tiles}</div>`;
}

const PERIOD_NAMES = { week: 'esta semana', day: 'hoy' };

function limitHtml({ period, limit, spent, remaining }, plan) {
  const monthName = formatMonth(plan.month).toLowerCase();
  const isMonthly = period === 'month';
  const monthText = `En ${monthName} te quedan ${formatMoney(Math.max(0, plan.remaining))} de ${formatMoney(plan.budget)}.`;
  return `
    <p>${remaining < 0 ? 'Te has pasado' : 'Te quedan'} ${isMonthly ? `en ${monthName}` : PERIOD_NAMES[period]}</p>
    <p class="big-figure">${formatMoney(Math.abs(remaining))}</p>
    <div class="text-brand-ink">${bar(spent, limit)}</div>
    <p class="mt-2 text-sm text-muted">Has gastado ${formatMoney(spent)} de ${formatMoney(limit)}, ${EXCEPTION_TEXT}.${isMonthly ? '' : ` ${monthText}`}</p>`;
}

export function renderBudget() {
  const state = getState();
  const plan = calculateBudget(state, toISODate(new Date()));

  if (!plan) {
    container.innerHTML = emptyMessage('La fecha de tu meta ya ha pasado. Pon una nueva en Ajustes para calcular el presupuesto.');
    return;
  }

  container.innerHTML = `${limitHtml(spendingLimit(state, plan, toISODate(new Date())), plan)}
    <p class="mt-2">${statusText(plan, state.settings)}</p>
    <button type="button" class="text-button" data-month="${plan.month}">${plan.isFixed ? 'Cambiar el presupuesto fijado' : 'Fijar el presupuesto de este mes'}</button>

    ${reservesHtml(plan, state.settings)}

    ${plan.upcomingMonths.length > 0 ? `<h2 class="section-title mt-3">Próximos meses</h2><p class="text-sm text-muted">Toca un mes para fijarlo. Los fijados tienen el borde azul.</p>${upcomingMonthsGrid(plan.upcomingMonths)}` : ''}`;
}

export function startBudget() {
  container.addEventListener('click', ({ target }) => {
    const month = target.closest('[data-month]')?.dataset.month;
    if (month) openMonthBudgetForm(month);
    if (target.id === 'edit-fixed') openFixedForm();
  });
}
