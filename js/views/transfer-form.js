// Ventana para pasar dinero entre cuentas y tarjetas, como al recargar una prepago.
// No es un gasto ni un ingreso: el total no cambia.
import { deleteTransaction, getState, saveTransaction } from '../data/store.js';
import { escapeHtml, formatDate, formatMoney } from '../format.js';
import { accountsWithBalance, MAIN_ACCOUNT_ID } from '../logic/accounts.js';
import { toISODate } from '../logic/dates.js';
import { isPositiveAmount, MAX_AMOUNT } from '../logic/limits.js';
import { parseAmount, toInputValue } from '../logic/money.js';
import { overdrawnText } from './account-picker.js';
import { runSaving, showNotice } from './notice.js';
import { submitOnce } from './submit-once.js';

const dialog = document.querySelector('#transfer-dialog');
const form = dialog.querySelector('form');
const fields = form.elements;
const error = form.querySelector('[role="alert"]');
const preview = form.querySelector('#transfer-preview');
const deleteButton = form.querySelector('#delete-transfer');

let editing = null;
// Lo elegido antes del último cambio, para intercambiarlas si se elige la misma dos veces
let chosen = {};

const showError = (text) => { error.textContent = text; };

const readTransfer = () => ({
  id: editing?.id ?? crypto.randomUUID(),
  type: 'transfer',
  amount: parseAmount(fields.amount.value),
  fromId: fields.fromId.value,
  toId: fields.toId.value,
  date: fields.date.value,
  note: '',
  createdAt: editing?.createdAt ?? Date.now(),
});

const others = () => getState().transactions.filter(({ id }) => id !== editing?.id);

function renderPreview() {
  const transfer = readTransfer();
  const before = accountsWithBalance({ ...getState(), transactions: others() });
  const after = accountsWithBalance({ ...getState(), transactions: [...others(), transfer] });
  preview.innerHTML = !isPositiveAmount(transfer.amount) ? '' : [transfer.fromId, transfer.toId].map((accountId) => {
    const index = before.findIndex(({ id }) => id === accountId);
    return `
      <div class="flex justify-between gap-3"><dt class="min-w-0 truncate">${escapeHtml(before[index].name)}</dt>
        <dd class="whitespace-nowrap tabular-nums"><span class="text-muted">${formatMoney(before[index].balance)} →</span> <strong class="font-semibold">${formatMoney(after[index].balance)}</strong></dd></div>`;
  }).join('');
}

// Recibe un traspaso guardado para editarlo
export function openTransferForm(transfer = null) {
  const accounts = accountsWithBalance(getState());
  const today = toISODate(new Date());
  // Al quitar la opción no se ven sus cuentas, así que no hay nada que elegir
  if (accounts.length < 2) {
    showNotice('Para cambiar este traspaso, añade «Cuentas y tarjetas» en Perfil.');
    return;
  }
  editing = transfer;
  form.reset();
  showError('');
  form.querySelector('#transfer-title').textContent = editing ? 'Editar traspaso' : 'Pasar dinero';
  const options = accounts.map(({ id, name }) => `<option value="${id}">${escapeHtml(name)}</option>`).join('');
  fields.fromId.innerHTML = options;
  fields.toId.innerHTML = options;
  chosen = { fromId: editing?.fromId ?? MAIN_ACCOUNT_ID, toId: editing?.toId ?? accounts[1].id };
  fields.fromId.value = chosen.fromId;
  fields.toId.value = chosen.toId;
  fields.amount.value = editing ? toInputValue(editing.amount) : '';
  fields.date.min = getState().settings.startDate;
  fields.date.max = today;
  fields.date.value = editing?.date ?? today;
  deleteButton.hidden = !editing;
  renderPreview();
  dialog.showModal();
}

function findError(transfer) {
  const { amount, date } = transfer;
  if (!isPositiveAmount(amount)) return `Escribe un importe mayor que cero y de ${formatMoney(MAX_AMOUNT)} como máximo.`;
  if (!date || date < fields.date.min || date > fields.date.max) {
    return `La fecha tiene que estar entre el ${formatDate(fields.date.min)} y hoy.`;
  }
  return overdrawnText([transfer], editing);
}

async function submit() {
  const transfer = readTransfer();
  showError(findError(transfer));
  if (error.textContent) return;
  await runSaving(async () => {
    await saveTransaction(transfer);
    dialog.close();
    showNotice('Traspaso guardado. Tu total no cambia.');
  }, showError);
}

function confirmDelete() {
  if (!window.confirm('¿Borrar este traspaso? El dinero vuelve a donde estaba.')) return;
  runSaving(async () => {
    await deleteTransaction(editing.id);
    dialog.close();
    showNotice('Traspaso borrado.');
  }, showError);
}

function changeAccount({ name }) {
  const other = name === 'fromId' ? 'toId' : 'fromId';
  if (fields.fromId.value === fields.toId.value) fields[other].value = chosen[name];
  chosen = { fromId: fields.fromId.value, toId: fields.toId.value };
}

export function startTransferForm() {
  submitOnce(form, submit);
  form.addEventListener('input', renderPreview);
  form.addEventListener('change', ({ target }) => {
    if (target.name === 'fromId' || target.name === 'toId') changeAccount(target);
    renderPreview();
  });
  deleteButton.addEventListener('click', confirmDelete);
  form.querySelector('#cancel-transfer').addEventListener('click', () => dialog.close());
}
