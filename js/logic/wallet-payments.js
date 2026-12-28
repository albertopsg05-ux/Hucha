// Lee el archivo de texto que escribe el atajo del iPhone al pagar con Apple Pay.
// Cada línea es un pago: fecha | importe | comercio. También vale fecha | comercio | importe.
import { accountIdOf, accountsWithBalance, MAIN_ACCOUNT_ID } from './accounts.js';
import { FIRST_DATE, LAST_DATE } from './dates.js';
import { isPositiveAmount } from './limits.js';
import { parseAmount } from './money.js';

export const MAX_PAYMENTS_BYTES = 1024 * 1024;
const MAX_NOTE = 80;
const DEFAULT_CONCEPT_ID = 'other';
const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

const pad = (value) => String(value).padStart(2, '0');

function toDate(year, month, day) {
  const date = `${year.length === 2 ? `20${year}` : year}-${pad(month)}-${pad(day)}`;
  const isReal = !Number.isNaN(Date.parse(date)) && new Date(date).toISOString().startsWith(date);
  return isReal && date >= FIRST_DATE && date <= LAST_DATE ? date : null;
}

// Atajos escribe la fecha según los ajustes del iPhone: «28 dic 2026, 13:01», «28/12/2026 13:01»
// o «2026-12-28T13:01:00+01:00». Devuelve null si no la entiende.
function parseDate(text) {
  const iso = text.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return toDate(iso[1], iso[2], iso[3]);
  const numeric = text.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4}|\d{2})(?!\d)/);
  if (numeric) return toDate(numeric[3], numeric[2], numeric[1]);
  const written = text.match(/^(\d{1,2}) (?:de )?([a-z]{3})[a-z]*\.? (?:de )?(\d{4})/i);
  const month = written ? MONTHS.indexOf(written[2].toLowerCase()) + 1 : 0;
  return month > 0 ? toDate(written[3], month, written[1]) : null;
}

const parseTime = (text) => text.match(/(\d{1,2}):(\d{2})/)?.slice(1).map(pad).join('') ?? '0000';

// En otra moneda devuelve null: guardarlo como euros sería un error
const parseEuros = (text) => parseAmount(text.replace(/EUR/i, ''));

// El importe va justo después de la fecha o al final. Si los dos parecen un importe, como en un
// comercio llamado «1880», manda el que lleva el símbolo del euro.
function splitDetails(fields) {
  const options = [
    { amountText: fields[0] ?? '', rest: fields.slice(1) },
    { amountText: fields.at(-1) ?? '', rest: fields.slice(0, -1) },
  ].filter(({ amountText }) => isPositiveAmount(parseEuros(amountText)));
  return options.find(({ amountText }) => /€|EUR/i.test(amountText)) ?? options[0];
}

function parseLine(line) {
  const [dateText, ...fields] = line.split('|');
  const details = splitDetails(fields);
  const cleanDate = dateText.replace(/\s+/g, ' ').trim();
  const date = parseDate(cleanDate);
  if (!date || !details) return null;
  const amount = parseEuros(details.amountText);
  return { date, time: parseTime(cleanDate), amount, merchant: details.rest.join('|').trim().slice(0, MAX_NOTE) };
}

// Al ejecutar el atajo a mano, sin pagar, el importe y el comercio llegan vacíos
const isEmptyPayment = (line) => /^[^|]*\|[\s|]*$/.test(line);

// Fallo fácil al crear el atajo: escribir la palabra «Importe» en vez de insertar la variable
const isTypedByHand = (line) => line.split('|').some((field) => field.trim().toLowerCase() === 'importe');

// Otro fallo fácil: poner la variable «Entrada de atajo», que llega vacía, en vez de «Fecha actual»
const hasNoDate = (line) => /^\s*\|/.test(line);

// Devuelve los pagos y cuántas líneas no se han entendido. El id sale del propio pago, así que
// es el mismo cada vez que se lee el archivo; el número final distingue dos pagos iguales.
export function parsePayments(text) {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/).filter((line) => line.trim() !== '');
  const filled = lines.filter((line) => !isEmptyPayment(line));
  const written = filled.filter((line) => !isTypedByHand(line));
  const parsed = written.map(parseLine);
  const repeats = new Map();
  const payments = parsed.filter(Boolean).map(({ time, ...payment }) => {
    const key = `wallet-${payment.date}-${time}-${payment.amount}`;
    const count = (repeats.get(key) ?? 0) + 1;
    repeats.set(key, count);
    return { id: `${key}-${count}`, ...payment };
  });
  return { payments, unreadCount: parsed.length - payments.length, hasTypedNames: written.length < filled.length, hasMissingDates: written.some(hasNoDate) };
}

// Los que faltan por revisar. Los anteriores al día de inicio ya están en el saldo inicial.
export function newPayments(payments, { transactions, importedPayments, settings }, today) {
  const known = new Set([...importedPayments, ...transactions.map(({ id }) => id)]);
  return payments.filter(({ id, date }) => !known.has(id) && date >= settings.startDate && date <= today);
}

// El concepto que se le puso la última vez a ese comercio
export function suggestConcept(merchant, transactions, concepts) {
  const name = merchant.toLowerCase();
  const last = transactions
    .filter(({ type, note }) => type === 'expense' && name !== '' && note.toLowerCase() === name)
    .toSorted((a, b) => b.createdAt - a.createdAt)[0];
  return concepts.some(({ id }) => id === last?.conceptId) ? last.conceptId : DEFAULT_CONCEPT_ID;
}

// La cuenta o tarjeta de los últimos pagos importados: casi siempre se paga con la misma
export function suggestAccount(transactions, settings) {
  const last = transactions
    .filter(({ id }) => id.startsWith('wallet-'))
    .toSorted((a, b) => b.createdAt - a.createdAt)[0];
  const lastId = accountIdOf(last ?? {});
  return accountsWithBalance({ settings, transactions }).some(({ id }) => id === lastId) ? lastId : MAIN_ACCOUNT_ID;
}
