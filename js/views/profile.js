// Perfil: nombre, foto, resumen desde que se usa la app y aspecto.
import { findConcept, getState, saveLimitPeriod, saveProfile } from '../data/store.js';
import { formatMoney, formatMonth } from '../format.js';
import { currentBalance } from '../logic/budget.js';
import { monthOf, toISODate } from '../logic/dates.js';
import { goalForecast, progressSummary, recentMonths } from '../logic/progress.js';
import { toProfilePhoto } from '../photo.js';
import { currentTheme, paintStatusBar, setTheme } from '../theme.js';
import { bar } from './components.js';
import { runSaving, showNotice } from './notice.js';

const RECENT_MONTHS = 3;

const view = document.querySelector('[data-view="profile"]');
const themeOptions = view.querySelector('#theme-options');
const limitOptions = view.querySelector('#limit-options');
const dialog = document.querySelector('#profile-dialog');
const form = dialog.querySelector('form');
const photoInput = form.querySelector('#profile-photo');
const removeButton = form.querySelector('#remove-photo');
const error = form.querySelector('[role="alert"]');

// Foto elegida en el formulario, sin guardar todavía
let draftPhoto = null;

const setText = (selector, text) => { view.querySelector(selector).textContent = text; };

// Enseña la foto o, si no hay, la inicial. Sin nombre se ve el dibujo de una persona.
function paintAvatar(avatar, { name, photo }) {
  const image = avatar.querySelector('img');
  const initial = avatar.querySelector('span');
  image.hidden = photo === null;
  if (photo) image.src = photo;
  initial.textContent = photo ? '' : name.slice(0, 1).toUpperCase();
  avatar.querySelector('svg').toggleAttribute('hidden', photo !== null || name !== '');
}

function forecastText(state, today) {
  const { status, month } = goalForecast(state, today);
  const progress = `${formatMoney(currentBalance(state))} de ${formatMoney(state.settings.goalAmount)}.`;
  const endings = {
    reached: '¡Ya la tienes!',
    early: 'Con un mes de datos te diré cuándo llegas.',
    never: 'A este ritmo no llegas: gastas casi todo lo que ingresas o más.',
  };
  return `${progress} ${endings[status] ?? `A este ritmo llegas en ${formatMonth(month).toLowerCase()}.`}`;
}

function monthsHtml(months) {
  const highest = Math.max(...months.map(({ total }) => total));
  return months.map(({ month, total }) => `
    <div class="pb-2">
      <p class="flex justify-between gap-3 text-sm"><span>${formatMonth(month)}</span><span class="font-medium tabular-nums">${formatMoney(total)}</span></p>
      <div class="text-brand-ink">${bar(total, highest)}</div>
    </div>`).join('');
}

export function renderProfile() {
  const state = getState();
  const { profile, settings } = state;
  const today = toISODate(new Date());
  const { saved, monthlyAverage, topConceptId, count } = progressSummary(state, today);

  document.querySelectorAll('[data-avatar="saved"]').forEach((avatar) => paintAvatar(avatar, profile));
  setText('#profile-name', profile.name || 'Tu perfil');
  setText('#profile-since', `Con Hucha desde ${formatMonth(monthOf(settings.startDate)).toLowerCase()}`);
  setText('#edit-profile', profile.name ? 'Editar' : 'Poner nombre');
  setText('#profile-saved-label', saved < 0 ? 'Tu saldo ha bajado' : 'Has ahorrado');
  setText('#profile-saved', formatMoney(Math.abs(saved)));
  setText('#profile-average', formatMoney(monthlyAverage));
  setText('#profile-top', topConceptId ? findConcept(topConceptId).name : 'Sin gastos aún');
  setText('#profile-count', String(count));
  setText('#profile-goal', forecastText(state, today));
  view.querySelector('#profile-goal-bar').innerHTML = bar(currentBalance(state), settings.goalAmount);
  view.querySelector('#profile-months').innerHTML = monthsHtml(recentMonths(state, today, RECENT_MONTHS));
  themeOptions.elements.theme.value = currentTheme();
  limitOptions.elements.limit.value = settings.limitPeriod;
}

function paintDraft() {
  paintAvatar(form.querySelector('[data-avatar="draft"]'), { name: form.elements.name.value.trim(), photo: draftPhoto });
  removeButton.hidden = draftPhoto === null;
}

function openForm() {
  const { name, photo } = getState().profile;
  form.reset();
  error.textContent = '';
  form.elements.name.value = name;
  draftPhoto = photo;
  paintDraft();
  dialog.showModal();
}

async function choosePhoto() {
  const [file] = photoInput.files;
  if (!file) return;
  try {
    draftPhoto = await toProfilePhoto(file);
    error.textContent = '';
  } catch (problem) {
    console.error(problem);
    error.textContent = 'No se ha podido abrir esa imagen. Prueba con otra.';
  } finally {
    // Permite volver a elegir la misma
    photoInput.value = '';
  }
  paintDraft();
}

function submit(event) {
  event.preventDefault();
  runSaving(async () => {
    await saveProfile({ name: form.elements.name.value.trim(), photo: draftPhoto });
    dialog.close();
    showNotice('Perfil guardado.');
  }, (text) => { error.textContent = text; });
}

export function startProfile() {
  view.querySelector('#edit-profile').addEventListener('click', openForm);
  themeOptions.addEventListener('change', ({ target }) => setTheme(target.value));
  limitOptions.addEventListener('change', ({ target }) => runSaving(() => saveLimitPeriod(target.value)));
  form.addEventListener('submit', submit);
  form.elements.name.addEventListener('input', paintDraft);
  photoInput.addEventListener('change', choosePhoto);
  removeButton.addEventListener('click', () => {
    draftPhoto = null;
    paintDraft();
  });
  form.querySelector('#cancel-profile').addEventListener('click', () => dialog.close());
  paintStatusBar();
}
