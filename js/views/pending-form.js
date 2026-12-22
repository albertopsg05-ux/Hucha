// Dinero pendiente: lo que te deben. No suma al saldo hasta que llega y se apunta como ingreso.
import { getState, savePendingMoney } from '../data/store.js';
import { escapeHtml, formatMoney } from '../format.js';
import { isPositiveAmount, MAX_AMOUNT } from '../logic/limits.js';
import { parseAmount } from '../logic/money.js';
import { totalAmount } from '../logic/summary.js';
import { runSaving } from './notice.js';
import { openTransactionForm } from './transaction-form.js';

const dialog = document.querySelector('#pending-dialog');
const form = dialog.querySelector('form');
const list = dialog.querySelector('#pending-list');
const status = document.querySelector('#pending-status');
const error = form.querySelector('[role="alert"]');

const showError = (text) => { error.textContent = text; };
const removePending = (id) => savePendingMoney(getState().settings.pendingMoney.filter((item) => item.id !== id));

export function renderPendingMoney() {
  const { pendingMoney } = getState().settings;
  status.textContent = pendingMoney.length > 0 ? formatMoney(totalAmount(pendingMoney)) : 'Nada pendiente';
  list.innerHTML = pendingMoney.map(({ id, name, amount }) => `
    <li class="flex min-h-14 items-center justify-between gap-3 border-t border-line">
      <span class="min-w-0"><span class="block truncate">${escapeHtml(name)}</span><span class="block text-sm font-medium tabular-nums">${formatMoney(amount)}</span></span>
      <span class="flex shrink-0 gap-4 text-sm">
        <button type="button" class="text-button" data-delete-pending="${id}">Borrar</button>
        <button type="button" class="text-button" data-receive-pending="${id}">Ha llegado</button>
      </span>
    </li>`).join('');
}

function submit(event) {
  event.preventDefault();
  const name = form.elements.name.value.trim();
  const amount = parseAmount(form.elements.amount.value);
  showError('');
  if (!name) showError('Escribe quién te lo debe o por qué.');
  else if (!isPositiveAmount(amount)) showError(`Escribe un importe mayor que cero y de ${formatMoney(MAX_AMOUNT)} como máximo.`);
  if (error.textContent) return;

  runSaving(async () => {
    await savePendingMoney([...getState().settings.pendingMoney, { id: crypto.randomUUID(), name, amount }]);
    form.reset();
  }, showError);
}

// Se quita de la lista solo cuando el ingreso se ha guardado
function receive(id) {
  const { name, amount } = getState().settings.pendingMoney.find((item) => item.id === id);
  dialog.close();
  openTransactionForm({ type: 'income', conceptId: 'other-income', amount, note: name }, () => removePending(id));
}

export function startPendingForm() {
  document.querySelector('#edit-pending').addEventListener('click', () => {
    form.reset();
    showError('');
    dialog.showModal();
  });
  form.addEventListener('submit', submit);
  form.querySelector('#close-pending').addEventListener('click', () => dialog.close());
  list.addEventListener('click', ({ target }) => {
    const { deletePending, receivePending } = target.dataset;
    if (receivePending) receive(receivePending);
    if (deletePending && window.confirm('¿Borrarlo sin apuntar el ingreso?')) {
      runSaving(() => removePending(deletePending), showError);
    }
  });
}
