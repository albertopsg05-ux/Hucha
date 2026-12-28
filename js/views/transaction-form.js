// Formulario para añadir, editar y borrar movimientos.
import { deleteTransaction, getState, saveTransaction } from '../data/store.js';
import { escapeHtml, formatDate, formatMoney } from '../format.js';
import { availableConcepts, sortByUse } from '../logic/concepts.js';
import { toISODate } from '../logic/dates.js';
import { exceedsMaxBalance, isPositiveAmount, MAX_AMOUNT } from '../logic/limits.js';
import { parseAmount, toInputValue } from '../logic/money.js';
import { runSaving, showNotice } from './notice.js';
import { submitOnce } from './submit-once.js';

const dialog = document.querySelector('#transaction-dialog');
const form = dialog.querySelector('form');
const fields = form.elements;
const error = form.querySelector('[role="alert"]');
const deleteButton = form.querySelector('#delete-transaction');

// Conceptos que se ven sin tocar «Ver más»
const FREQUENT_COUNT = 5;

let editing = null;
let showsAllConcepts = false;
let afterSaving = null;

const showError = (text) => { error.textContent = text; };

function renderConceptOptions(selectedId) {
  const { concepts, transactions } = getState();
  const available = sortByUse(availableConcepts(concepts, selectedId), transactions)
    .filter(({ type }) => type === fields.type.value);
  // «Ver más» no compensa si solo escondería uno
  const showsAll = showsAllConcepts || available.length <= FREQUENT_COUNT + 1;
  const options = showsAll
    ? available
    : available.filter(({ id }, index) => index < FREQUENT_COUNT || id === selectedId);
  form.querySelector('#concept-options').innerHTML = options.map(({ id, name }) => `
    <label class="chip chip-small"><input type="radio" name="concept" value="${id}" class="sr-only">${escapeHtml(name)}</label>`).join('')
    + (showsAll ? '' : '<button type="button" class="chip chip-small" id="more-concepts">Ver más</button>');
  fields.concept.value = options.some(({ id }) => id === selectedId) ? selectedId : options[0].id;
}

// Recibe un movimiento guardado para editarlo, o valores iniciales sin id para uno nuevo.
// onSaved se llama después de guardarlo.
export function openTransactionForm(initial = {}, onSaved = null) {
  const today = toISODate(new Date());
  editing = initial.id ? initial : null;
  afterSaving = onSaved;
  showsAllConcepts = false;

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
  if (!isPositiveAmount(amount)) return `Escribe un importe mayor que cero y de ${formatMoney(MAX_AMOUNT)} como máximo.`;
  if (!date || date < fields.date.min || date > fields.date.max) {
    return `La fecha tiene que estar entre el ${formatDate(fields.date.min)} y hoy.`;
  }
  if (exceedsMaxBalance(getState(), { type: fields.type.value, amount }, editing)) {
    return `Con ese ingreso, el saldo pasaría de ${formatMoney(MAX_AMOUNT)}, que es el máximo.`;
  }
  return '';
}

async function submit() {
  const amount = parseAmount(fields.amount.value);
  const date = fields.date.value;
  const problem = findError(amount, date);
  showError(problem);
  if (problem) return;

  const transaction = {
    ...editing,
    id: editing?.id ?? crypto.randomUUID(),
    type: fields.type.value,
    amount,
    conceptId: fields.concept.value,
    date,
    note: fields.note.value.trim(),
    createdAt: editing?.createdAt ?? Date.now(),
  };
  await runSaving(async () => {
    await saveTransaction(transaction);
    await afterSaving?.();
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
  submitOnce(form, submit);
  form.addEventListener('change', ({ target }) => {
    if (target.name === 'type') renderConceptOptions();
  });
  form.querySelector('#concept-options').addEventListener('click', ({ target }) => {
    if (target.id !== 'more-concepts') return;
    showsAllConcepts = true;
    renderConceptOptions(fields.concept.value);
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
