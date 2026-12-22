// Módulo Conceptos: en qué se va el dinero. Al tocar un concepto se ven sus movimientos.
import { findConcept, getState } from '../data/store.js';
import { escapeHtml, formatMoney, formatMonth } from '../format.js';
import { monthOf, toISODate } from '../logic/dates.js';
import { groupByMonth, groupExpensesByConcept, totalExpenses } from '../logic/summary.js';
import { bar, emptyMessage, TRANSACTION_ROW_HEIGHT, transactionRow } from './components.js';
import { onPageChange, renderPage } from './pager.js';

const ALL_MONTHS = 'all';
// Coincide con la altura de .concept-row en el CSS
const CONCEPT_ROW_HEIGHT = 52;

const view = document.querySelector('[data-view="concepts"]');
const periodSelect = view.querySelector('#concepts-period');
const list = view.querySelector('#concepts-list');
const title = view.querySelector('#concepts-title');
const backButton = view.querySelector('#concepts-back');

// Concepto abierto, o null si se ve la lista de todos
let openConceptId = null;
let page = 0;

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
      <span class="flex justify-between gap-3">
        <span class="min-w-0 truncate font-medium">${escapeHtml(findConcept(conceptId).name)}</span>
        <span class="whitespace-nowrap tabular-nums"><span class="text-muted">${percentage} %</span> <span class="ml-2 font-medium">${formatMoney(total)}</span></span>
      </span>
      <span class="text-brand-ink">${bar(total, periodTotal)}</span>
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

  if (groups.length === 0) {
    list.innerHTML = emptyMessage('No hay gastos en este periodo.');
    return;
  }
  page = renderPage(list, openGroup
    ? { items: openGroup.transactions, rowHeight: TRANSACTION_ROW_HEIGHT, page, rowHtml: transactionRow }
    : { items: groups, rowHeight: CONCEPT_ROW_HEIGHT, page, rowHtml: (group) => conceptRow(group, total) });
}

function openConcept(conceptId) {
  openConceptId = conceptId;
  page = 0;
  renderConcepts();
}

export function startConcepts() {
  periodSelect.addEventListener('change', () => openConcept(null));
  backButton.addEventListener('click', () => openConcept(null));
  list.addEventListener('click', ({ target }) => {
    const conceptId = target.closest('[data-concept-id]')?.dataset.conceptId;
    if (conceptId) openConcept(conceptId);
  });
  onPageChange(list, (newPage) => {
    page = newPage;
    renderConcepts();
  });
}
