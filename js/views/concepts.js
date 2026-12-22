// Módulo Conceptos: en qué se va el dinero. Al tocar un concepto se ven sus movimientos.
import { findConcept, getState } from '../data/store.js';
import { escapeHtml, formatMoney, formatMonth } from '../format.js';
import { monthOf, toISODate } from '../logic/dates.js';
import { groupByMonth, groupExpensesByConcept, totalExpenses } from '../logic/summary.js';
import { bar, emptyMessage, transactionList } from './components.js';
import { conceptIcon } from './concept-icons.js';

const ALL_MONTHS = 'all';

const view = document.querySelector('[data-view="concepts"]');
const periodSelect = view.querySelector('#concepts-period');
const list = view.querySelector('#concepts-list');
const title = view.querySelector('#concepts-title');
const backButton = view.querySelector('#concepts-back');

// Concepto abierto, o null si se ve la lista de todos
let openConceptId = null;

function renderPeriodOptions(transactions) {
  const currentMonth = monthOf(toISODate(new Date()));
  const months = groupByMonth(transactions).map(({ month }) => month);
  if (!months.includes(currentMonth)) months.unshift(currentMonth);

  const selected = periodSelect.value || currentMonth;
  periodSelect.innerHTML = months.map((month) => `<option value="${month}">${formatMonth(month)}</option>`).join('')
    + `<option value="${ALL_MONTHS}">Todos los meses</option>`;
  // El mes elegido puede haberse quedado sin movimientos
  periodSelect.value = selected === ALL_MONTHS || months.includes(selected) ? selected : currentMonth;
}

function conceptRow({ conceptId, total }, periodTotal) {
  const percentage = Math.round((total / periodTotal) * 100);
  return `
    <button type="button" class="concept-row" data-concept-id="${conceptId}">
      ${conceptIcon(conceptId)}
      <span class="min-w-0 flex-1"><span class="flex justify-between gap-3">
        <span class="min-w-0 truncate font-medium">${escapeHtml(findConcept(conceptId).name)}</span>
        <span class="whitespace-nowrap tabular-nums"><span class="text-muted">${percentage} %</span> <span class="ml-2 font-semibold">${formatMoney(total)}</span></span>
      </span>
      <span class="text-brand-ink">${bar(total, periodTotal)}</span></span>
    </button>`;
}

export function renderConcepts() {
  const { transactions } = getState();
  renderPeriodOptions(transactions);

  const period = periodSelect.value;
  const visible = period === ALL_MONTHS ? transactions : transactions.filter(({ date }) => monthOf(date) === period);
  const total = totalExpenses(visible);
  const groups = groupExpensesByConcept(visible);
  const openGroup = groups.find(({ conceptId }) => conceptId === openConceptId);

  view.querySelector('#concepts-total').textContent = formatMoney(openGroup?.total ?? total);
  title.textContent = openGroup ? findConcept(openConceptId).name : 'Todos los conceptos';
  backButton.hidden = !openGroup;

  const rows = openGroup
    ? transactionList(openGroup.transactions)
    : groups.map((group) => conceptRow(group, total)).join('');
  list.innerHTML = rows || emptyMessage('No hay gastos en este periodo.');
}

function openConcept(conceptId) {
  openConceptId = conceptId;
  renderConcepts();
  // La lista nueva se ve desde el principio
  view.querySelector('.view-body').scrollTop = 0;
}

export function startConcepts() {
  periodSelect.addEventListener('change', () => openConcept(null));
  backButton.addEventListener('click', () => openConcept(null));
  list.addEventListener('click', ({ target }) => {
    const conceptId = target.closest('[data-concept-id]')?.dataset.conceptId;
    if (conceptId) openConcept(conceptId);
  });
}
