// Módulo Conceptos: en qué se va el dinero, y alta de conceptos propios.
import { deleteConcept, findConcept, getState, saveConcept } from '../data/store.js';
import { DEFAULT_CONCEPTS } from '../data/default-concepts.js';
import { escapeHtml, formatMoney, formatMonth } from '../format.js';
import { monthOf, toISODate } from '../logic/dates.js';
import { groupByMonth, groupExpensesByConcept, totalExpenses } from '../logic/summary.js';
import { bar, emptyMessage, renderKeepingOpen, transactionList } from './components.js';
import { runSaving } from './notice.js';

const ALL_MONTHS = 'all';

const periodSelect = document.querySelector('#concepts-period');
const list = document.querySelector('#concepts-list');
const customList = document.querySelector('#custom-concepts');
const form = document.querySelector('#concept-form');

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

function conceptItem({ conceptId, total, transactions }, periodTotal) {
  const percentage = Math.round((total / periodTotal) * 100);
  return `
    <details class="border-t border-line" data-key="${conceptId}">
      <summary class="summary-row">
        <span class="flex justify-between gap-3">
          <span class="min-w-0 truncate font-medium">${escapeHtml(findConcept(conceptId).name)}</span>
          <span class="whitespace-nowrap tabular-nums"><span class="text-muted">${percentage} %</span> <span class="ml-2 font-medium">${formatMoney(total)}</span></span>
        </span>
        <span class="text-brand-ink">${bar(total, periodTotal)}</span>
      </summary>
      <div class="pb-4 pl-4">${transactionList(transactions)}</div>
    </details>`;
}

function renderCustomConcepts({ concepts, transactions }) {
  customList.innerHTML = concepts.slice(DEFAULT_CONCEPTS.length).map(({ id, name }) => {
    const isUsed = transactions.some(({ conceptId }) => conceptId === id);
    const action = isUsed
      ? '<span class="text-sm text-muted">En uso</span>'
      : `<button type="button" class="text-button" data-delete-concept="${id}">Borrar</button>`;
    return `<li class="flex min-h-12 items-center justify-between gap-3 border-t border-line">
      <span class="min-w-0 truncate">${escapeHtml(name)}</span>${action}</li>`;
  }).join('');
}

export function renderConcepts() {
  const state = getState();
  renderPeriodOptions(state.transactions);

  const period = periodSelect.value;
  const visible = period === ALL_MONTHS
    ? state.transactions
    : state.transactions.filter(({ date }) => monthOf(date) === period);
  const total = totalExpenses(visible);

  document.querySelector('#concepts-total').textContent = formatMoney(total);
  renderKeepingOpen(
    list,
    groupExpensesByConcept(visible).map((group) => conceptItem(group, total)).join('')
      || emptyMessage('No hay gastos en este periodo.'),
  );
  renderCustomConcepts(state);
}

function addConcept(event) {
  event.preventDefault();
  const name = form.elements.name.value.trim();
  const isRepeated = getState().concepts.some((concept) => concept.name.toLowerCase() === name.toLowerCase());
  const error = form.querySelector('[role="alert"]');

  error.textContent = '';
  if (!name) error.textContent = 'Escribe un nombre para el concepto.';
  else if (isRepeated) error.textContent = 'Ya existe un concepto con ese nombre.';
  if (error.textContent) return;

  runSaving(async () => {
    await saveConcept({ id: crypto.randomUUID(), name, type: 'expense' });
    form.reset();
  });
}

export function startConcepts() {
  periodSelect.addEventListener('change', renderConcepts);
  form.addEventListener('submit', addConcept);
  customList.addEventListener('click', ({ target }) => {
    const id = target.dataset.deleteConcept;
    if (id) runSaving(() => deleteConcept(id));
  });
}
