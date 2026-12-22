// Crédito de la API: lo que queda y formulario para escribir el saldo que marca Anthropic.
import { MICROS_PER_DOLLAR } from '../claude/pricing.js';
import { getState, setCreditBalance } from '../data/store.js';
import { formatDollars } from '../format.js';
import { estimatedReplies, remainingCredit } from '../logic/credit.js';
import { parseAmount } from '../logic/money.js';
import { runSaving, showNotice } from './notice.js';

const status = document.querySelector('#credit-status');
const openButton = document.querySelector('#edit-credit');
const dialog = document.querySelector('#credit-dialog');
const form = dialog.querySelector('form');
const field = form.elements.balance;
const error = form.querySelector('[role="alert"]');

const showError = (text) => { error.textContent = text; };

export function renderCredit() {
  const { credit } = getState();
  openButton.textContent = credit ? 'Actualizar' : 'Escribir mi saldo';
  if (!credit) {
    status.textContent = 'Aún no sé cuánto crédito tienes.';
    return;
  }
  const replies = estimatedReplies(credit);
  status.textContent = `Te quedan unos ${formatDollars(remainingCredit(credit))}`
    + (replies === null ? '.' : `, para unos ${replies} mensajes.`);
}

function submit(event) {
  event.preventDefault();
  const cents = parseAmount(field.value.replace('$', ''));
  if (cents === null || cents < 0) {
    showError('Escribe el saldo en dólares, por ejemplo 4,85.');
    return;
  }
  runSaving(async () => {
    await setCreditBalance((cents * MICROS_PER_DOLLAR) / 100);
    dialog.close();
    showNotice('Saldo guardado. A partir de ahora voy restando cada mensaje.');
  }, showError);
}

export function startCreditForm() {
  openButton.addEventListener('click', () => {
    form.reset();
    showError('');
    dialog.showModal();
  });
  form.addEventListener('submit', submit);
  form.querySelector('#cancel-credit').addEventListener('click', () => dialog.close());
}
