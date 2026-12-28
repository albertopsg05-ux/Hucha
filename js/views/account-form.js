// Ventana para añadir, cambiar y quitar una cuenta o tarjeta.
import { deleteAccount, getState, saveAccounts } from '../data/store.js';
import { formatMoney } from '../format.js';
import { accountsWithBalance, CARD, MAIN_ACCOUNT_ID } from '../logic/accounts.js';
import { currentBalance } from '../logic/budget.js';
import { isBalanceInRange, MAX_AMOUNT } from '../logic/limits.js';
import { parseAmount, toInputValue } from '../logic/money.js';
import { createIconPicker } from './icon-picker.js';
import { runSaving, showNotice } from './notice.js';
import { submitOnce } from './submit-once.js';

const dialog = document.querySelector('#account-dialog');
const form = dialog.querySelector('form');
const fields = form.elements;
const error = form.querySelector('[role="alert"]');
const deleteButton = form.querySelector('#delete-account');
const pickerPanel = form.querySelector('details');
const picker = createIconPicker(form.querySelector('[data-icon-picker]'), form.querySelector('[data-icon-preview]'));

const DEFAULT_ICONS = { account: 'bank', [CARD]: 'card' };

// La que se está cambiando, con su saldo, o null si es nueva
let editing = null;
// Mientras no se elija un icono, se propone el de cada tipo
let hasChosenIcon = false;

const showError = (text) => { error.textContent = text; };
const isMain = () => editing?.id === MAIN_ACCOUNT_ID;

// Con un id se abre para cambiarla
export function openAccountForm(id) {
  const accounts = accountsWithBalance(getState());
  editing = accounts.find((account) => account.id === id) ?? null;
  hasChosenIcon = editing !== null;
  form.reset();
  showError('');
  form.querySelector('#account-title').textContent = editing ? 'Cambiar cuenta o tarjeta' : 'Añadir cuenta o tarjeta';
  fields.name.value = editing?.name ?? '';
  fields.kind.value = editing?.kind ?? CARD;
  fields.balance.value = editing ? toInputValue(editing.balance) : '';
  // El saldo de la principal es lo que queda del total: se corrige en Ajustes
  form.querySelector('#account-kind').hidden = isMain();
  form.querySelector('#account-balance').hidden = isMain();
  form.querySelector('#account-counted').hidden = editing !== null;
  form.querySelector('#account-counted-text').textContent = `Ese dinero ya está sumado en «${accounts[0].name}»`;
  form.querySelector('#main-account-help').hidden = !isMain();
  form.querySelector('.button-primary').textContent = editing ? 'Guardar' : 'Añadir';
  deleteButton.hidden = editing === null || isMain();
  pickerPanel.open = false;
  picker.setStyle({ icon: editing?.icon ?? DEFAULT_ICONS[fields.kind.value], color: editing?.color });
  dialog.showModal();
}

function findNameError(name, accounts) {
  if (!name) return 'Escribe un nombre, por ejemplo Prepago.';
  const isRepeated = accounts.some((account) => account.id !== editing?.id && account.name.toLowerCase() === name.toLowerCase());
  return isRepeated ? 'Ya tienes otra con ese nombre.' : '';
}

// totalChange: cuánto cambia el saldo total al guardar
function findBalanceError({ balance, kind, isCounted, totalChange }, main) {
  if (!isBalanceInRange(balance)) return `Escribe cuánto tiene, hasta ${formatMoney(MAX_AMOUNT)}.`;
  if (kind === CARD && balance < 0 && balance !== editing?.balance) return 'Una tarjeta con saldo propio no puede estar en negativo.';
  if (isCounted && balance > main.balance) return `En «${main.name}» hay ${formatMoney(main.balance)}: no puede incluir ese saldo.`;
  if (totalChange > 0 && currentBalance(getState()) + totalChange > MAX_AMOUNT) {
    return `Entre todas pasarían de ${formatMoney(MAX_AMOUNT)}, que es el máximo.`;
  }
  return '';
}

function buildAccount(name) {
  const { settings } = getState();
  const accounts = accountsWithBalance(getState());
  const balance = parseAmount(fields.balance.value);
  const isCounted = editing === null && fields.isCounted.checked;
  const change = balance - (editing?.balance ?? 0);
  const totalChange = isCounted ? 0 : change;
  const problem = findBalanceError({ balance, kind: fields.kind.value, isCounted, totalChange }, accounts[0]);
  if (problem) return { problem };

  const previous = settings.accounts.find(({ id }) => id === editing?.id);
  const saved = {
    id: previous?.id ?? crypto.randomUUID(),
    name,
    kind: fields.kind.value,
    startBalance: (previous?.startBalance ?? 0) + change,
    ...picker.getStyle(),
  };
  return {
    changes: {
      accounts: previous
        ? settings.accounts.map((account) => (account.id === saved.id ? saved : account))
        : [...settings.accounts, saved],
      // Si no estaba sumado, el total sube y la principal se queda como estaba
      startBalance: settings.startBalance + totalChange,
    },
  };
}

async function submit() {
  const name = fields.name.value.trim();
  showError(findNameError(name, accountsWithBalance(getState())));
  if (error.textContent) return;
  const { problem, changes } = isMain() ? { changes: { mainAccount: { name, ...picker.getStyle() } } } : buildAccount(name);
  if (problem) {
    showError(problem);
    return;
  }
  const text = editing ? 'Cambios guardados.' : `Añadida: ${name}.`;
  await runSaving(async () => {
    await saveAccounts(changes);
    dialog.close();
    showNotice(text);
  }, showError);
}

function confirmDelete() {
  const main = accountsWithBalance(getState())[0].name;
  const { id, name, balance } = editing;
  const question = `¿Quitar «${name}»? Sus ${formatMoney(balance)} y sus movimientos pasan a «${main}», y se borran los traspasos entre las dos. Tu total no cambia. No se puede deshacer.`;
  if (!window.confirm(question)) return;
  runSaving(async () => {
    await deleteAccount(id);
    dialog.close();
    showNotice(`Quitada: ${name}.`);
  }, showError);
}

export function startAccountForm() {
  submitOnce(form, submit);
  deleteButton.addEventListener('click', confirmDelete);
  form.querySelector('#cancel-account').addEventListener('click', () => dialog.close());
  form.addEventListener('change', ({ target }) => {
    if (target.name === 'icon') hasChosenIcon = true;
    if (target.name === 'kind' && !hasChosenIcon) picker.setStyle({ ...picker.getStyle(), icon: DEFAULT_ICONS[target.value] });
  });
}
