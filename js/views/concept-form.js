// Ventana para crear y borrar conceptos propios.
import { deleteConcept, getState, saveConcept } from '../data/store.js';
import { DEFAULT_CONCEPTS } from '../data/default-concepts.js';
import { escapeHtml } from '../format.js';
import { runSaving } from './notice.js';

const dialog = document.querySelector('#concept-dialog');
const form = dialog.querySelector('form');
const customList = dialog.querySelector('#custom-concepts');
const error = form.querySelector('[role="alert"]');

const showError = (text) => { error.textContent = text; };

export function renderCustomConcepts() {
  const { concepts, transactions, settings } = getState();
  customList.innerHTML = concepts.slice(DEFAULT_CONCEPTS.length).map(({ id, name }) => {
    const isUsed = [...transactions, ...settings.fixedExpenses].some(({ conceptId }) => conceptId === id);
    const action = isUsed
      ? '<span class="text-sm text-muted">En uso</span>'
      : `<button type="button" class="text-button" data-delete-concept="${id}">Borrar</button>`;
    return `<li class="flex min-h-12 items-center justify-between gap-3 border-t border-line">
      <span class="min-w-0 truncate">${escapeHtml(name)}</span>${action}</li>`;
  }).join('');
}

function addConcept(event) {
  event.preventDefault();
  const name = form.elements.name.value.trim();
  const isRepeated = getState().concepts.some((concept) => concept.name.toLowerCase() === name.toLowerCase());

  showError('');
  if (!name) showError('Escribe un nombre para el concepto.');
  else if (isRepeated) showError('Ya existe un concepto con ese nombre.');
  if (error.textContent) return;

  runSaving(async () => {
    await saveConcept({ id: crypto.randomUUID(), name, type: 'expense' });
    form.reset();
  }, showError);
}

export function startConceptForm() {
  document.querySelector('#edit-concepts').addEventListener('click', () => {
    form.reset();
    showError('');
    dialog.showModal();
  });
  form.addEventListener('submit', addConcept);
  form.querySelector('#close-concepts').addEventListener('click', () => dialog.close());
  customList.addEventListener('click', ({ target }) => {
    const id = target.dataset.deleteConcept;
    if (id) runSaving(() => deleteConcept(id), showError);
  });
}
