// Lista de opciones con su interruptor. La usan la primera pantalla y «Qué quieres en Hucha».
import { conceptIcon } from './concept-icons.js';

export const OPTIONS = [
  { name: 'vehicle', icon: 'fuel', title: 'Coche o moto', details: 'Repostajes y dinero apartado para ellos' },
  { name: 'fixed', icon: 'subscriptions', title: 'Gastos fijos', details: 'Suscripciones que se apuntan solas' },
  { name: 'pending', icon: 'pay', title: 'Te deben', details: 'Dinero que te tienen que devolver' },
  { name: 'accounts', icon: 'card', title: 'Cuentas y tarjetas', details: 'Varias cuentas, o una tarjeta con su propio saldo' },
  { name: 'claude', icon: 'claude', title: 'Claude', details: 'Chat dentro de la app. Se paga aparte, con tu clave de API' },
];

// chosen: { vehicle, fixed, pending, accounts, claude }, con true en lo que se usa
export const optionListHtml = (chosen) => OPTIONS.map(({ name, icon, title, details }) => `
  <label class="list-row cursor-pointer">${conceptIcon(icon)}
    <span class="min-w-0 flex-1"><span class="block font-medium">${title}</span><span class="block text-sm text-muted">${details}</span></span>
    <input type="checkbox" role="switch" class="switch" name="${name}" ${chosen[name] ? 'checked' : ''}>
  </label>`).join('');

// Enseña u oculta lo que lleva data-option en index.html
export function showChosenOptions(chosen) {
  document.querySelectorAll('[data-option]').forEach((element) => {
    element.hidden = !chosen[element.dataset.option];
  });
}
