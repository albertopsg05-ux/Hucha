// Fechas como texto ISO (AAAA-MM-DD) y meses como AAAA-MM: se ordenan y comparan solos.
// Fechas que admite la app. Sin límite, una fecha absurda la bloquearía calculando meses.
export const FIRST_DATE = '2000-01-01';
export const LAST_DATE = '2099-12-31';

const DAY_IN_MS = 24 * 60 * 60 * 1000;

const pad = (number) => String(number).padStart(2, '0');

export function toISODate(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export const monthOf = (isoDate) => isoDate.slice(0, 7);

export const firstDayOf = (month) => `${month}-01`;

export function lastDayOf(month) {
  const [year, monthNumber] = month.split('-').map(Number);
  // El día 0 del mes siguiente es el último del mes actual
  return `${month}-${new Date(Date.UTC(year, monthNumber, 0)).getUTCDate()}`;
}

// Ese día del mes o, si el mes no lo tiene, el último
export function dateInMonth(month, day) {
  const date = `${month}-${pad(day)}`;
  const lastDay = lastDayOf(month);
  return date < lastDay ? date : lastDay;
}

// "2026-01" con -1 -> "2025-12"
export function addMonths(month, step) {
  const [year, monthNumber] = month.split('-').map(Number);
  return new Date(Date.UTC(year, monthNumber - 1 + step)).toISOString().slice(0, 7);
}

export const nextMonth = (month) => addMonths(month, 1);

// Todos los meses entre dos, ambos incluidos
export function monthsBetween(first, last) {
  const months = [];
  for (let month = first; month <= last; month = nextMonth(month)) months.push(month);
  return months;
}

// Se calcula en UTC para que el cambio de hora no descuadre los días
export function addDays(isoDate, days) {
  return new Date(Date.parse(isoDate) + days * DAY_IN_MS).toISOString().slice(0, 10);
}

export function daysBetween(first, last) {
  return Math.round((Date.parse(last) - Date.parse(first)) / DAY_IN_MS);
}

export function daysOf(month) {
  const count = Number(lastDayOf(month).slice(8));
  return Array.from({ length: count }, (_, index) => `${month}-${pad(index + 1)}`);
}

// 0 es lunes y 6 es domingo
export const weekdayOf = (isoDate) => (new Date(isoDate).getUTCDay() + 6) % 7;
