// Módulo Meses: calendario de cada mes con sus movimientos. Al tocar un día se ven solo los suyos.
import { getState } from '../data/store.js';
import { formatLongDate, formatMoney, formatMonth } from '../format.js';
import { addMonths, monthOf, toISODate } from '../logic/dates.js';
import { sortByNewest, totalExpenses, totalIncome } from '../logic/summary.js';
import { overspentDays } from '../logic/spending-limit.js';
import { calendarHtml } from './calendar.js';
import { emptyMessage, TRANSACTION_ROW_HEIGHT, transactionRow } from './components.js';
import { onPageChange, renderPage } from './pager.js';

// Meses anteriores al actual que se pueden ver. Los datos más antiguos se conservan.
const PREVIOUS_MONTHS = 3;

const view = document.querySelector('[data-view="months"]');
const calendar = view.querySelector('#month-calendar');
const list = view.querySelector('#month-transactions');
const previousButton = view.querySelector('#previous-month');
const nextButton = view.querySelector('#next-month');

// Lo que se está mirando. Sin mes elegido se enseña el actual.
let selectedMonth = null;
let selectedDate = null;
let page = 0;

function renderList(monthTransactions) {
  const items = selectedDate ? monthTransactions.filter(({ date }) => date === selectedDate) : monthTransactions;
  view.querySelector('#month-list-title').textContent = selectedDate ? formatLongDate(selectedDate) : 'Todo el mes';
  view.querySelector('#clear-date').hidden = selectedDate === null;
  if (items.length === 0) {
    list.innerHTML = emptyMessage(selectedDate ? 'Ese día no hay movimientos.' : 'Este mes no hay movimientos.');
    return;
  }
  page = renderPage(list, {
    items: sortByNewest(items), rowHeight: TRANSACTION_ROW_HEIGHT, page, rowHtml: transactionRow,
  });
}

export function renderMonths() {
  const { settings, transactions } = getState();
  const today = toISODate(new Date());
  const currentMonth = monthOf(today);
  const month = selectedMonth ?? currentMonth;
  const monthTransactions = transactions.filter(({ date }) => monthOf(date) === month);

  view.querySelector('#month-title').textContent = formatMonth(month);
  view.querySelector('#month-spent').textContent = formatMoney(totalExpenses(monthTransactions));
  view.querySelector('#month-received').textContent = formatMoney(totalIncome(monthTransactions));
  previousButton.disabled = month <= monthOf(settings.startDate) || month <= addMonths(currentMonth, -PREVIOUS_MONTHS);
  nextButton.disabled = month >= currentMonth;
  calendar.innerHTML = calendarHtml({
    month, transactions: monthTransactions, overspent: overspentDays(getState(), month, today), today, selectedDate, isInteractive: true,
  });
  renderList(monthTransactions);
}

function changeMonth(step) {
  selectedMonth = addMonths(selectedMonth ?? monthOf(toISODate(new Date())), step);
  selectedDate = null;
  page = 0;
  renderMonths();
}

function selectDate(date) {
  // Tocar otra vez el mismo día vuelve a enseñar todo el mes
  selectedDate = date === selectedDate ? null : date;
  page = 0;
  renderMonths();
}

export function startMonths() {
  previousButton.addEventListener('click', () => changeMonth(-1));
  nextButton.addEventListener('click', () => changeMonth(1));
  view.querySelector('#clear-date').addEventListener('click', () => selectDate(null));
  calendar.addEventListener('click', ({ target }) => {
    const date = target.closest('[data-date]')?.dataset.date;
    if (date) selectDate(date);
  });
  onPageChange(list, (newPage) => {
    page = newPage;
    renderMonths();
  });
}
