// Módulo Meses: registro mes a mes con sus movimientos.
import { getState } from '../data/store.js';
import { formatMoney, formatMonth } from '../format.js';
import { groupByMonth, totalExpenses, totalIncome } from '../logic/summary.js';
import { bar, emptyMessage, renderKeepingOpen, transactionList } from './components.js';

const list = document.querySelector('#months-list');

function monthItem({ month, transactions }, highestExpense) {
  const expenses = totalExpenses(transactions);
  return `
    <details class="border-t border-line" data-key="${month}">
      <summary class="summary-row">
        <span class="flex justify-between gap-3">
          <span class="font-medium">${formatMonth(month)}</span>
          <span class="font-medium tabular-nums">${formatMoney(expenses)}</span>
        </span>
        <span class="text-brand-ink">${bar(expenses, highestExpense)}</span>
        <span class="mt-1 block text-sm text-muted">Ingresos: ${formatMoney(totalIncome(transactions))}</span>
      </summary>
      <div class="pb-4 pl-4">${transactionList(transactions)}</div>
    </details>`;
}

export function renderMonths() {
  const months = groupByMonth(getState().transactions);
  const highestExpense = Math.max(0, ...months.map(({ transactions }) => totalExpenses(transactions)));
  renderKeepingOpen(
    list,
    months.map((item) => monthItem(item, highestExpense)).join('')
      || emptyMessage('Cuando apuntes un gasto, aparecerá aquí dentro de su mes.'),
  );
}
