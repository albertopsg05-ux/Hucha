// Módulo Presupuesto: lo que se puede gastar este mes y el plan de los siguientes.
import { getState } from '../data/store.js';
import { HAS_CLAUDE, HAS_VEHICLE } from '../edition.js';
import { formatDate, formatMoney, formatMonth, formatShortMonth } from '../format.js';
import { calculateBudget } from '../logic/budget.js';
import { toISODate } from '../logic/dates.js';
import { bar, emptyMessage } from './components.js';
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
const RESERVED_NAMES = [HAS_VEHICLE && 'combustible', HAS_CLAUDE && 'Claude'].filter(Boolean);
const EXCEPTION_TEXT = RESERVED_NAMES.length > 0 ? `, sin contar ${RESERVED_NAMES.join(' ni ')}` : '';

function reservesHtml(plan) {
  if (RESERVED_NAMES.length === 0) return '';
  const lines = [];
  if (HAS_VEHICLE) lines.push(fuelText(plan));
  if (HAS_CLAUDE) lines.push(`Claude: ${formatMoney(plan.claudeReserve)} hasta la meta.`);
  return `<h2 class="section-title mt-1">Dinero apartado</h2>${lines.map((line) => `<p class="text-sm text-muted">${line}</p>`).join('')}`;
}

function upcomingMonthsGrid(months) {
  const tiles = months.map(({ month, amount, isFixed }) => `
    <button type="button" class="month-tile ${isFixed ? 'month-tile-fixed' : ''}" data-month="${month}">
      <span class="block text-xs text-muted">${formatShortMonth(month)}</span>
      <span class="font-medium tabular-nums">${formatMoney(amount)}</span>${isFixed ? '<span class="sr-only"> (fijado)</span>' : ''}
    </button>`).join('');
  return `<div class="mt-2 grid grid-cols-4 gap-2">${tiles}</div>`;
}

export function renderBudget() {
  const state = getState();
  const plan = calculateBudget(state, toISODate(new Date()));

  if (!plan) {
    container.innerHTML = emptyMessage('La fecha de tu meta ya ha pasado. Pon una nueva en Ajustes para calcular el presupuesto.');
    return;
  }

  const isOverspent = plan.remaining < 0;
  container.innerHTML = `
    <p>${isOverspent ? 'Te has pasado' : 'Te quedan'} en ${formatMonth(plan.month).toLowerCase()}</p>
    <p class="big-figure">${formatMoney(Math.abs(plan.remaining))}</p>
    <div class="text-brand-ink">${bar(plan.spent, plan.budget)}</div>
    <p class="mt-2 text-sm text-muted">Has gastado ${formatMoney(plan.spent)} de ${formatMoney(plan.budget)}${EXCEPTION_TEXT}.</p>
    <p class="mt-2">${statusText(plan, state.settings)}</p>
    <button type="button" class="text-button" data-month="${plan.month}">${plan.isFixed ? 'Cambiar el presupuesto fijado' : 'Fijar el presupuesto de este mes'}</button>

    ${reservesHtml(plan)}

    ${plan.upcomingMonths.length > 0 ? `<h2 class="section-title mt-3">Próximos meses</h2><p class="text-sm text-muted">Toca un mes para fijarlo. Los fijados tienen el borde azul.</p>${upcomingMonthsGrid(plan.upcomingMonths)}` : ''}`;
}

export function startBudget() {
  container.addEventListener('click', ({ target }) => {
    const month = target.closest('[data-month]')?.dataset.month;
    if (month) openMonthBudgetForm(month);
  });
}
