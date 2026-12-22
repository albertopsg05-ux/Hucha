// Módulo Presupuesto: lo que se puede gastar este mes y el plan de los siguientes.
import { getState } from '../data/store.js';
import { formatDate, formatMoney, formatMonth } from '../format.js';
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
  return `Próximo repostaje hacia el ${formatDate(refuels[0])}. Hay ${formatMoney(fuelReserve)} apartados para ${count} hasta la meta.`;
}

function upcomingMonthsList(months) {
  const highest = Math.max(0, ...months.map(({ amount }) => amount));
  return months.map(({ month, amount, isFixed }) => `
    <button type="button" class="block w-full border-t border-line py-3 text-left" data-month="${month}">
      <span class="flex justify-between gap-3">
        <span>${formatMonth(month)}${isFixed ? ' <span class="text-sm text-muted">(fijado)</span>' : ''}</span>
        <span class="font-medium tabular-nums">${formatMoney(amount)}</span>
      </span>
      <span class="text-brand-ink">${bar(amount, highest)}</span>
    </button>`).join('');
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
    <p class="mt-5">${isOverspent ? 'Te has pasado' : 'Te quedan'} en ${formatMonth(plan.month).toLowerCase()}</p>
    <p class="big-figure">${formatMoney(Math.abs(plan.remaining))}</p>
    <div class="text-brand-ink">${bar(plan.spent, plan.budget)}</div>
    <p class="mt-2 text-muted">Has gastado ${formatMoney(plan.spent)} de ${formatMoney(plan.budget)}, sin contar combustible ni Claude.</p>
    <p class="mt-4">${statusText(plan, state.settings)}</p>
    <button type="button" class="text-button" data-month="${plan.month}">${plan.isFixed ? 'Cambiar el presupuesto fijado' : 'Fijar el presupuesto de este mes'}</button>

    <h2 class="section-title">Dinero apartado</h2>
    <p class="mt-2 text-muted">${fuelText(plan)}</p>
    <p class="mt-2 text-muted">Para hablar con Claude hay ${formatMoney(plan.claudeReserve)} apartados hasta la meta.</p>

    ${plan.upcomingMonths.length > 0 ? `<h2 class="section-title">Próximos meses</h2><p class="mb-3 text-muted">Toca un mes para fijar su presupuesto.</p>${upcomingMonthsList(plan.upcomingMonths)}` : ''}`;
}

export function startBudget() {
  container.addEventListener('click', ({ target }) => {
    const month = target.closest('[data-month]')?.dataset.month;
    if (month) openMonthBudgetForm(month);
  });
}
