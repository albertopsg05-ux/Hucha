// Trozos de HTML que comparten varias pantallas.
import { findConcept } from '../data/store.js';
import { escapeHtml, formatDate, formatMoney } from '../format.js';

export const emptyMessage = (text) => `<p class="text-muted">${text}</p>`;

// Coincide con la altura de .list-row en el CSS
export const TRANSACTION_ROW_HEIGHT = 56;

export function transactionRow({ id, type, amount, conceptId, date, note }) {
  const conceptName = findConcept(conceptId).name;
  const sign = type === 'expense' ? '−' : '+';
  const details = note ? `${conceptName}, ${formatDate(date)}` : formatDate(date);
  return `
    <button type="button" class="list-row" data-transaction-id="${id}">
      <span class="min-w-0">
        <span class="block truncate">${escapeHtml(note || conceptName)}</span>
        <span class="block truncate text-sm text-muted">${escapeHtml(details)}</span>
      </span>
      <span class="font-medium whitespace-nowrap tabular-nums">${sign}${formatMoney(amount)}</span>
    </button>`;
}

export const transactionList = (transactions) => transactions.map(transactionRow).join('');

// Barra de proporción. Es decorativa: la cifra siempre aparece escrita al lado.
export function bar(value, max) {
  const percentage = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  return `
    <span class="bar" aria-hidden="true">
      <span class="block h-full rounded-full bg-current" style="width: ${percentage}%"></span>
    </span>`;
}
