// Navegación: muestra la pantalla que indica el hash de la URL (#home, #budget...).
import { getState } from './data/store.js';
import { usesOption } from './logic/options.js';

const DEFAULT_VIEW = 'home';
const SETTINGS_VIEW = 'settings';
// Pantallas con acceso a Ajustes: su flecha vuelve a la que se tocó
const SETTINGS_ORIGINS = ['home', 'account', 'profile'];

const views = document.querySelectorAll('[data-view]');
const settingsBack = document.querySelector('#settings-back');
const links = document.querySelectorAll('[data-nav]');

function currentViewName() {
  // Sin ajustes no hay saldo que mostrar: primero hay que rellenarlos
  if (!getState().settings) return SETTINGS_VIEW;
  const requested = location.hash.slice(1);
  const isUnused = requested === 'claude' && !usesOption(getState().settings, 'claude');
  const exists = !isUnused && [...views].some((view) => view.dataset.view === requested);
  return exists ? requested : DEFAULT_VIEW;
}

export function showCurrentView() {
  const current = currentViewName();

  views.forEach((view) => {
    view.hidden = view.dataset.view !== current;
  });

  links.forEach((link) => {
    // aria-current avisa a los lectores de pantalla y activa el estilo del enlace
    if (link.hash === `#${current}`) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });

  const isFirstTime = !getState().settings;
  document.querySelector('#dock').hidden = isFirstTime;
  settingsBack.hidden = isFirstTime;
}

export function startRouter() {
  window.addEventListener('hashchange', ({ oldURL }) => {
    showCurrentView();
    if (currentViewName() === SETTINGS_VIEW) {
      const origin = new URL(oldURL).hash.slice(1);
      settingsBack.hash = SETTINGS_ORIGINS.includes(origin) ? origin : DEFAULT_VIEW;
    }
    // Cada pantalla se abre desde arriba, aunque antes se hubiera bajado
    document.querySelector('.view:not([hidden]) .view-body')?.scrollTo(0, 0);
  });
  showCurrentView();
}
