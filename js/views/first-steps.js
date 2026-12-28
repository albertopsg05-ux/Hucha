// Primera vez que se abre la app: primero se elige qué usar y después se rellenan los datos.
import { getState } from '../data/store.js';
import { FIRST_OPTIONS } from '../logic/options.js';
import { optionListHtml, showChosenOptions } from './option-list.js';

const view = document.querySelector('[data-view="settings"]');
const chooser = view.querySelector('#first-options');
const list = chooser.querySelector('#first-option-list');
const settingsForm = view.querySelector('#settings-form');
const changeButton = view.querySelector('#change-first-options');

let chosen = { ...FIRST_OPTIONS };
let hasChosen = false;

export const getFirstOptions = () => chosen;

export function renderFirstSteps() {
  const isFirstTime = getState().settings === null;
  if (!isFirstTime) {
    // Si se borran los datos, se vuelve a empezar por el primer paso
    chosen = { ...FIRST_OPTIONS };
    hasChosen = false;
  }
  const isChoosing = isFirstTime && !hasChosen;
  chooser.hidden = !isChoosing;
  settingsForm.hidden = isChoosing;
  changeButton.hidden = !isFirstTime || isChoosing;
  if (!isFirstTime) return;

  view.querySelector('.page-title').textContent = isChoosing ? 'Tu Hucha' : 'Tus datos';
  view.querySelector('#settings-intro').textContent = isChoosing
    ? 'Tus datos se guardan solo en este dispositivo.'
    : 'Solo te pide lo que has elegido.';
  list.innerHTML = optionListHtml(chosen);
  showChosenOptions(chosen);
}

function goToStep(isDone) {
  hasChosen = isDone;
  renderFirstSteps();
  view.querySelector('.view-body').scrollTo(0, 0);
}

export function startFirstSteps() {
  list.addEventListener('change', ({ target }) => { chosen = { ...chosen, [target.name]: target.checked }; });
  chooser.querySelector('#confirm-first-options').addEventListener('click', () => goToStep(true));
  changeButton.addEventListener('click', () => goToStep(false));
}
