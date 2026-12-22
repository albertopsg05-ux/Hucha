// Formulario para añadir, editar y borrar movimientos.
import { CLAUDE_CONCEPT_ID, FUEL_CONCEPT_ID } from '../data/default-concepts.js';
import { deleteTransaction, getState, saveTransaction } from '../data/store.js';
import { HAS_CLAUDE, HAS_VEHICLE } from '../edition.js';
import { escapeHtml, formatDate } from '../format.js';
import { toISODate } from '../logic/dates.js';
import { parseAmount, toInputValue } from '../logic/money.js';
import { runSaving, showNotice } from './notice.js';

const dialog = document.querySelector('#transaction-dialog');
const form = dialog.querySelector('form');
const fields = form.elements;
const error = form.querySelector('[role="alert"]');
const deleteButton = form.querySelector('#delete-transaction');

let editing = null;

const showError = (text) => { error.textContent = text; };

// Conceptos que no usa esta versión. Solo salen al editar un gasto que ya los tenía.
const UNUSED_CONCEPT_IDS = [
  ...(HAS_CLAUDE ? [] : [CLAUDE_CONCEPT_ID]),
  ...(HAS_VEHICLE ? [] : [FUEL_CONCEPT_ID]),
];
const isAvailable = (id, selectedId) => id === selectedId || !UNUSED_CONCEPT_IDS.includes(id);

function renderConceptOptions(selectedId) {
  const options = getState().concepts
    .filter(({ id, type }) => type === fields.type.value && isAvailable(id, selectedId));
  form.querySelector('#concept-options').innerHTML = options.map(({ id, name }) => `
    <label class="chip"><input type="radio" name="concept" value="${id}" class="sr-only">${escapeHtml(name)}</label>`).join('');
  fields.concept.value = options.some(({ id }) => id === selectedId) ? selectedId : options[0].id;
}

// Recibe un movimiento guardado para editarlo, o valores iniciales sin id para uno nuevo
export function openTransactionForm(initial = {}) {
  const today = toISODate(new Date());
  editing = initial.id ? initial : null;

  form.reset();
  showError('');
  dialog.querySelector('h2').textContent = editing ? 'Editar movimiento' : 'Añadir movimiento';
  deleteButton.hidden = !editing;

  fields.type.value = initial.type ?? 'expense';
  renderConceptOptions(initial.conceptId);
  fields.amount.value = initial.amount ? toInputValue(initial.amount) : '';
  fields.date.min = getState().settings.startDate;
  fields.date.max = today;
  fields.date.value = initial.date ?? today;
  fields.note.value = initial.note ?? '';
  dialog.showModal();
}

function findError(amount, date) {
  if (amount === null || amount <= 0) return 'Escribe un importe mayor que cero, por ejemplo 12,50.';
  if (!date || date < fields.date.min || date > fields.date.max) {
    return `La fecha tiene que estar entre el ${formatDate(fields.date.min)} y hoy.`;
  }
  return '';
}

function submit(event) {
  event.preventDefault();
  const amount = parseAmount(fields.amount.value);
  const date = fields.date.value;
  const problem = findError(amount, date);
  showError(problem);
  if (problem) return;

  const transaction = {
    id: editing?.id ?? crypto.randomUUID(),
    type: fields.type.value,
    amount,
    conceptId: fields.concept.value,
    date,
    note: fields.note.value.trim(),
    createdAt: editing?.createdAt ?? Date.now(),
  };
  runSaving(async () => {
    await saveTransaction(transaction);
    dialog.close();
    showNotice('Movimiento guardado.');
  }, showError);
}

function confirmDelete() {
  if (!window.confirm('¿Borrar este movimiento? No se puede deshacer.')) return;
  runSaving(async () => {
    await deleteTransaction(editing.id);
    dialog.close();
    showNotice('Movimiento borrado.');
  }, showError);
}

export function startTransactionForm() {
  form.addEventListener('submit', submit);
  form.addEventListener('change', ({ target }) => {
    if (target.name === 'type') renderConceptOptions();
  });
  deleteButton.addEventListener('click', confirmDelete);
  form.querySelector('#cancel-transaction').addEventListener('click', () => dialog.close());
  document.querySelector('#add-transaction').addEventListener('click', () => openTransactionForm());

  // Cualquier fila de movimiento, esté en la pantalla que esté, abre su edición
  document.querySelector('main').addEventListener('click', ({ target }) => {
    const id = target.closest('[data-transaction-id]')?.dataset.transactionId;
    if (id) openTransactionForm(getState().transactions.find((transaction) => transaction.id === id));
  });
}
