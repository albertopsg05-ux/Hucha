// Ventana de gastos fijos: verlos, añadirlos, cambiarlos y borrarlos. También los apunta cuando toca.
import { RESERVED_CONCEPT_IDS } from '../data/default-concepts.js';
import { getState, recordDueCharges, saveFixedExpenses } from '../data/store.js';
import { escapeHtml, formatMoney } from '../format.js';
import { availableConcepts } from '../logic/concepts.js';
import { toISODate } from '../logic/dates.js';
import { firstChargeMonth } from '../logic/fixed-expenses.js';
import { isPositiveAmount, MAX_AMOUNT } from '../logic/limits.js';
import { parseAmount, toInputValue } from '../logic/money.js';
import { conceptIcon } from './concept-icons.js';
import { runSaving, showNotice } from './notice.js';

const dialog = document.querySelector('#fixed-dialog');
const form = dialog.querySelector('form');
const fields = form.elements;
const list = dialog.querySelector('#fixed-list');
const error = form.querySelector('[role="alert"]');
const saveButton = form.querySelector('.button-primary');
const deleteButton = form.querySelector('#delete-fixed');

let editingId = null;

const showError = (text) => { error.textContent = text; };
const today = () => toISODate(new Date());

export function renderFixedExpenses() {
  list.innerHTML = getState().settings.fixedExpenses.map(({ id, name, amount, day, conceptId }) => `
    <li><button type="button" class="list-row" data-fixed-id="${id}">
      ${conceptIcon(conceptId)}
      <span class="min-w-0 flex-1"><span class="block truncate font-medium">${escapeHtml(name)}</span><span class="block text-sm text-muted">Cada día ${day}</span></span>
      <span class="font-semibold whitespace-nowrap tabular-nums">−${formatMoney(amount)}</span>
    </button></li>`).join('');
}

// Sin gasto, el formulario queda listo para añadir uno nuevo
function fillForm(expense) {
  const { concepts } = getState();
  const options = availableConcepts(concepts, expense?.conceptId)
    .filter(({ id, type }) => type === 'expense' && !RESERVED_CONCEPT_IDS.includes(id));
  editingId = expense?.id ?? null;
  form.reset();
  showError('');
  fields.concept.innerHTML = options.map(({ id, name }) => `<option value="${id}">${escapeHtml(name)}</option>`).join('');
  fields.concept.value = expense?.conceptId ?? 'subscriptions';
  fields.name.value = expense?.name ?? '';
  fields.amount.value = expense ? toInputValue(expense.amount) : '';
  fields.day.value = expense?.day ?? '';
  saveButton.textContent = expense ? 'Guardar cambios' : 'Añadir';
  deleteButton.hidden = !expense;
}

export function openFixedForm() {
  fillForm();
  dialog.showModal();
}

function findError({ name, amount, day }) {
  if (!name) return 'Escribe qué pagas, por ejemplo Spotify.';
  if (!isPositiveAmount(amount)) return `Escribe un importe mayor que cero y de ${formatMoney(MAX_AMOUNT)} como máximo.`;
  if (!Number.isInteger(day) || day < 1 || day > 31) return 'El día del cobro va del 1 al 31.';
  return '';
}

function submit(event) {
  event.preventDefault();
  const { fixedExpenses } = getState().settings;
  const previous = fixedExpenses.find(({ id }) => id === editingId);
  const values = {
    name: fields.name.value.trim(),
    amount: parseAmount(fields.amount.value),
    day: Number(fields.day.value),
    conceptId: fields.concept.value,
  };
  showError(findError(values));
  if (error.textContent) return;

  // Al cambiar el día no se vuelve a apuntar un mes que ya lo está
  const first = firstChargeMonth(values.day, today());
  const nextMonth = previous && previous.nextMonth > first ? previous.nextMonth : first;
  const saved = { id: previous?.id ?? crypto.randomUUID(), ...values, nextMonth };
  runSaving(async () => {
    await saveFixedExpenses(previous
      ? fixedExpenses.map((expense) => (expense.id === saved.id ? saved : expense))
      : [...fixedExpenses, saved]);
    fillForm();
  }, showError);
}

function confirmDelete() {
  if (!window.confirm('¿Borrar este gasto fijo? Lo que ya está apuntado se queda.')) return;
  runSaving(async () => {
    await saveFixedExpenses(getState().settings.fixedExpenses.filter(({ id }) => id !== editingId));
    fillForm();
  }, showError);
}

// Apunta los que hayan vencido, también los de los días en que no se abrió la app.
// Devuelve cuántos ha apuntado.
export async function recordFixedExpenses() {
  if (!getState().settings) return 0;
  let recorded = [];
  await runSaving(async () => { recorded = await recordDueCharges(today()); });
  if (recorded.length === 1) showNotice(`Gasto fijo apuntado: ${recorded[0].note}, ${formatMoney(recorded[0].amount)}.`);
  if (recorded.length > 1) showNotice(`He apuntado ${recorded.length} gastos fijos.`);
  return recorded.length;
}

export function startFixedForm() {
  form.addEventListener('submit', submit);
  deleteButton.addEventListener('click', confirmDelete);
  form.querySelector('#close-fixed').addEventListener('click', () => dialog.close());
  list.addEventListener('click', ({ target }) => {
    const id = target.closest('[data-fixed-id]')?.dataset.fixedId;
    if (id) fillForm(getState().settings.fixedExpenses.find((expense) => expense.id === id));
  });
}
