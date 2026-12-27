// Ventana para elegir el icono y el color de la paga o del sueldo.
import { getState, findConcept, saveIncomeStyle } from '../data/store.js';
import { defaultIcon } from '../data/icon-options.js';
import { iconStyle } from '../logic/icon-style.js';
import { createIconPicker } from './icon-picker.js';
import { runSaving } from './notice.js';

const dialog = document.querySelector('#income-style-dialog');
const form = dialog.querySelector('form');
const error = form.querySelector('[role="alert"]');
const picker = createIconPicker(form.querySelector('[data-icon-picker]'), form.querySelector('[data-icon-preview]'));

let editingConceptId = null;

const showError = (text) => { error.textContent = text; };

export function openIncomeStyleForm(conceptId) {
  const { icon, color } = iconStyle(getState().settings, { conceptId });
  editingConceptId = conceptId;
  showError('');
  form.querySelector('#income-style-title').textContent = findConcept(conceptId).name;
  picker.setStyle({ icon: icon ?? defaultIcon(conceptId), color });
  dialog.showModal();
}

export function startIncomeStyleForm() {
  form.querySelector('#cancel-income-style').addEventListener('click', () => dialog.close());
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    runSaving(async () => {
      await saveIncomeStyle(editingConceptId, picker.getStyle());
      dialog.close();
    }, showError);
  });
}
