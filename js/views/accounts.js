// Lista de cuentas y tarjetas: en Cuenta, con lo que se puede hacer, y resumida en el saldo de Inicio.
import { getState } from '../data/store.js';
import { escapeHtml, formatMoney } from '../format.js';
import { accountsWithBalance, CARD, MAIN_ACCOUNT_ID, MAX_ACCOUNTS } from '../logic/accounts.js';
import { openAccountForm } from './account-form.js';
import { conceptIcon } from './concept-icons.js';
import { openTransferForm } from './transfer-form.js';

const section = document.querySelector('#accounts');
const tiles = document.querySelector('#home-accounts');

function detailsOf({ id, kind }) {
  if (id === MAIN_ACCOUNT_ID) return 'Cuenta principal';
  return kind === CARD ? 'Tarjeta con saldo propio' : 'Cuenta';
}

const accountRow = (account) => `
  <button type="button" class="list-row" data-account-id="${account.id}">
    ${conceptIcon(account.icon, account)}
    <span class="min-w-0 flex-1"><span class="block truncate font-medium">${escapeHtml(account.name)}</span><span class="block text-sm text-muted">${detailsOf(account)}</span></span>
    <span class="font-semibold whitespace-nowrap tabular-nums">${formatMoney(account.balance)}</span>
  </button>`;

const accountTile = ({ name, balance }) => `
  <span class="account-tile"><span class="block truncate text-sm text-muted">${escapeHtml(name)}</span><span class="block font-bold whitespace-nowrap tabular-nums">${formatMoney(balance)}</span></span>`;

export function renderAccounts() {
  const accounts = accountsWithBalance(getState());
  const hasSeveral = accounts.length > 1;
  section.querySelector('#account-list').innerHTML = accounts.map(accountRow).join('');
  section.querySelector('#add-account').hidden = accounts.length > MAX_ACCOUNTS;
  section.querySelector('#accounts-help').hidden = hasSeveral;
  section.querySelector('#transfer-money').hidden = !hasSeveral;
  document.querySelectorAll('[data-balance-label]').forEach((label) => {
    label.textContent = hasSeveral ? 'Tienes en total' : 'Tienes en la cuenta';
  });
  tiles.hidden = !hasSeveral;
  tiles.classList.toggle('account-tiles-three', accounts.length % 3 === 0);
  tiles.innerHTML = hasSeveral ? accounts.map(accountTile).join('') : '';
}

export function startAccounts() {
  section.addEventListener('click', ({ target }) => {
    const id = target.closest('[data-account-id]')?.dataset.accountId;
    if (id) openAccountForm(id);
  });
  section.querySelector('#add-account').addEventListener('click', () => openAccountForm());
  section.querySelector('#transfer-money').addEventListener('click', () => openTransferForm());
}
