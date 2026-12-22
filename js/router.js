// Navegación: muestra la pantalla que indica el hash de la URL (#home, #budget...).
import { getState } from './data/store.js';

const DEFAULT_VIEW = 'home';
const SETTINGS_VIEW = 'settings';
const CHAT_VIEW = 'claude';

const views = document.querySelectorAll('[data-view]');
const links = document.querySelectorAll('[data-nav]');

function currentViewName() {
  // Sin ajustes no hay saldo que mostrar: primero hay que rellenarlos
  if (!getState().settings) return SETTINGS_VIEW;
  const requested = location.hash.slice(1);
  const exists = [...views].some((view) => view.dataset.view === requested);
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
  document.querySelector('nav').hidden = isFirstTime;
  // El chat ya tiene su propia forma de apuntar y necesita el espacio
  document.querySelector('#action-bar').hidden = isFirstTime || current === CHAT_VIEW;
}

export function startRouter() {
  window.addEventListener('hashchange', () => {
    showCurrentView();
    // Cada pantalla se abre desde arriba, aunque antes se hubiera bajado
    document.querySelector('.view:not([hidden]) .view-body')?.scrollTo(0, 0);
  });
  showCurrentView();
}
