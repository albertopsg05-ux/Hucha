// Calendario de un mes con lo gastado cada día. Lo usan Inicio y Meses.
import { formatDate, formatMoney } from '../format.js';
import { daysOf, weekdayOf } from '../logic/dates.js';
import { expensesByDay } from '../logic/summary.js';

const WEEKDAYS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

// En la casilla no caben los céntimos: 12,50 € -> "13 €" y 1.234 € -> "1,2k"
function shortAmount(cents) {
  const euros = Math.max(1, Math.round(cents / 100));
  if (euros < 1000) return `${euros}<span class="calendar-euro"> €</span>`;
  return `${(euros / 1000).toLocaleString('es-ES', { maximumFractionDigits: 1 })}k`;
}

function dayHtml(date, { spent, isOverspent, today, selectedDate, isInteractive }) {
  const styles = ['calendar-day'];
  if (spent) styles.push('calendar-day-spent');
  if (isOverspent) styles.push('calendar-day-overspent');
  if (date === today) styles.push('calendar-day-today');
  if (date === selectedDate) styles.push('calendar-day-selected');

  const content = `<span>${Number(date.slice(8))}</span>${spent ? `<span class="calendar-amount">${shortAmount(spent)}</span>` : ''}`;
  if (!isInteractive) return `<li class="${styles.join(' ')}">${content}</li>`;
  const label = `${formatDate(date)}, ${spent ? formatMoney(spent) : 'sin gastos'}${isOverspent ? ', por encima del límite' : ''}`;
  return `<li class="flex min-w-0"><button type="button" class="${styles.join(' ')} w-full" data-date="${date}"
    aria-label="${label}" aria-pressed="${date === selectedDate}">${content}</button></li>`;
}

// overspent: días en los que se superó el límite diario
export function calendarHtml({ month, transactions, overspent, ...options }) {
  const days = daysOf(month);
  const spentByDay = expensesByDay(transactions);
  const gaps = '<li aria-hidden="true"></li>'.repeat(weekdayOf(days[0]));
  return `
    <div class="calendar text-center text-xs text-muted" aria-hidden="true">${WEEKDAYS.map((day) => `<span>${day}</span>`).join('')}</div>
    <ol class="calendar mt-1 flex-1 auto-rows-fr">${gaps}${days.map((date) => dayHtml(date, {
    spent: spentByDay.get(date), isOverspent: overspent.has(date), ...options,
  })).join('')}</ol>`;
}
