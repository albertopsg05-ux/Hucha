// Importa los pagos con Apple Pay que ha apuntado el atajo. No se guarda nada sin revisarlo antes.
import { getState, saveImportedPayments } from '../data/store.js';
import { escapeHtml, formatDate, formatMoney } from '../format.js';
import { withAccount } from '../logic/accounts.js';
import { availableConcepts, sortByUse } from '../logic/concepts.js';
import { toISODate } from '../logic/dates.js';
import { MAX_PAYMENTS_BYTES, newPayments, parsePayments, suggestAccount, suggestConcept } from '../logic/wallet-payments.js';
import { fillAccountSelect, overdrawnText } from './account-picker.js';
import { runSaving, showNotice } from './notice.js';
import { submitOnce } from './submit-once.js';

const dialog = document.querySelector('#import-dialog');
const form = dialog.querySelector('form');
const list = form.querySelector('#import-list');
const warning = form.querySelector('#import-warning');
const error = form.querySelector('[role="alert"]');
const SKIP = '';

let pending = [];

const showError = (text) => { error.textContent = text; };

const countText = (count, one, many) => (count === 1 ? `1 ${one}` : `${count} ${many}`);

const unreadText = (count) => (count === 0 ? '' : `${countText(count, 'línea del archivo no se ha entendido', 'líneas del archivo no se han entendido')}. Puede faltar la fecha o ser un pago en otra moneda: apúntalo a mano.`);

function paymentRow({ id, date, amount, merchant }, concepts, transactions) {
  const selected = suggestConcept(merchant, transactions, concepts);
  const name = merchant || 'Sin comercio';
  const options = concepts.map((concept) => (
    `<option value="${concept.id}" ${concept.id === selected ? 'selected' : ''}>${escapeHtml(concept.name)}</option>`
  )).join('');
  return `
    <li class="grid gap-2 py-3">
      <span class="flex items-baseline justify-between gap-3">
        <span class="min-w-0"><span class="block truncate font-medium">${escapeHtml(name)}</span><span class="block text-sm text-muted">${formatDate(date)}</span></span>
        <span class="font-semibold whitespace-nowrap tabular-nums">${formatMoney(amount)}</span>
      </span>
      <select name="${id}" class="input" aria-label="Concepto de ${escapeHtml(name)}, ${formatMoney(amount)}">${options}<option value="${SKIP}">No apuntar</option></select>
    </li>`;
}

function openReview(payments, unreadCount) {
  const { transactions } = getState();
  const expenses = sortByUse(availableConcepts(getState()), transactions).filter(({ type }) => type === 'expense');
  pending = payments;
  showError('');
  warning.textContent = unreadText(unreadCount);
  list.innerHTML = payments.map((payment) => paymentRow(payment, expenses, transactions)).join('');
  fillAccountSelect(form.elements.account, suggestAccount(transactions, getState().settings));
  dialog.showModal();
}

async function readFile({ target }) {
  const [file] = target.files;
  if (!file) return;
  try {
    if (file.size > MAX_PAYMENTS_BYTES) throw new Error('Archivo demasiado grande');
    const { payments, unreadCount, hasTypedNames, hasMissingDates } = parsePayments(await file.text());
    const found = newPayments(payments, getState(), toISODate(new Date()));
    if (found.length > 0) openReview(found, unreadCount);
    else if (payments.length === 0 && hasTypedNames) showNotice('El atajo tiene «Importe» y «Comercio» escritos a mano. Bórralos e inserta las variables de la barra del teclado.');
    else if (payments.length === 0 && hasMissingDates) showNotice('A tu atajo le falta la fecha. Usa la variable «Fecha actual», no «Entrada de atajo».');
    else if (payments.length === 0) showNotice('En ese archivo no hay pagos que Hucha entienda. No se ha cambiado nada.');
    else showNotice(`No hay pagos nuevos. ${unreadText(unreadCount)}`.trim());
  } catch (problem) {
    console.error(problem);
    showNotice('No se ha podido leer ese archivo. No se ha cambiado nada.');
  } finally {
    // Permite volver a elegir el mismo archivo
    target.value = '';
  }
}

async function submit() {
  const now = Date.now();
  const transactions = pending
    .map(({ id, date, amount, merchant }, index) => ({
      id, type: 'expense', amount, conceptId: form.elements[id].value, date, note: merchant, createdAt: now + index,
    }))
    .filter(({ conceptId }) => conceptId !== SKIP)
    .map((transaction) => withAccount(transaction, form.elements.account.value));
  showError(overdrawnText(transactions));
  if (error.textContent) return;
  await runSaving(async () => {
    await saveImportedPayments(transactions, pending.map(({ id }) => id));
    dialog.close();
    showNotice(transactions.length === 0 ? 'No se ha apuntado ningún pago.' : `${countText(transactions.length, 'pago apuntado', 'pagos apuntados')}.`);
  }, showError);
}

export function startImportPayments() {
  document.querySelector('#import-payments').addEventListener('change', readFile);
  submitOnce(form, submit);
  form.querySelector('#cancel-import').addEventListener('click', () => dialog.close());
}
