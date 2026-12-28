// Varias cuentas y tarjetas con su propio saldo.
// El saldo total sigue siendo el de siempre: settings.startBalance más los movimientos. Las cuentas
// añadidas guardan el suyo, y la principal es lo que queda del total. Así, quien no añade ninguna no
// nota nada, y quitar una devuelve su dinero a la principal sin cambiar el total.
import { currentBalance } from './budget.js';

export const MAIN_ACCOUNT_ID = 'main';
export const DEFAULT_MAIN_ACCOUNT = { name: 'Cuenta', icon: 'bank' };
export const MAX_ACCOUNTS = 8; // Sin contar la principal
export const CARD = 'card';
export const ACCOUNT_KINDS = ['account', CARD];

export const isTransfer = ({ type }) => type === 'transfer';

const activeAccounts = ({ options, accounts = [] }) => (options?.accounts === true ? accounts : []);

// Lo que suma o resta un movimiento en esa cuenta añadida
function changeIn(accountId, { type, amount, accountId: usedId, fromId, toId }) {
  if (type === 'transfer') return (toId === accountId ? amount : 0) - (fromId === accountId ? amount : 0);
  if (usedId !== accountId) return 0;
  return type === 'income' ? amount : -amount;
}

const balanceOf = ({ id, startBalance }, transactions) => (
  transactions.reduce((total, transaction) => total + changeIn(id, transaction), startBalance)
);

// La principal primero: [{ id, name, kind, icon, color, balance }]. Sin cuentas añadidas solo está ella.
export function accountsWithBalance({ settings, transactions }) {
  const extras = activeAccounts(settings).map(({ startBalance, ...account }) => ({
    ...account, balance: balanceOf({ ...account, startBalance }, transactions),
  }));
  const extrasTotal = extras.reduce((total, { balance }) => total + balance, 0);
  const main = {
    ...DEFAULT_MAIN_ACCOUNT, ...settings.mainAccount, id: MAIN_ACCOUNT_ID, kind: 'account',
    balance: currentBalance({ settings, transactions }) - extrasTotal,
  };
  return [main, ...extras];
}

// La cuenta de un movimiento. Los de la principal no la guardan, como los anteriores a las cuentas.
export const accountIdOf = ({ accountId }) => accountId ?? MAIN_ACCOUNT_ID;

export function withAccount({ accountId: previous, ...item }, accountId) {
  return accountId === MAIN_ACCOUNT_ID ? item : { ...item, accountId };
}

// Una tarjeta no puede gastar más de lo que tiene. Devuelve la que se quedaría en negativo, con
// su saldo de ahora, al guardar esos movimientos en lugar de previous. Si ya lo estaba, solo cuenta si empeora.
export function overdrawnCard(state, added, previous = null) {
  const transactions = [...state.transactions.filter(({ id }) => id !== previous?.id), ...added];
  const after = accountsWithBalance({ ...state, transactions });
  return accountsWithBalance(state).find(({ kind, balance }, index) => (
    kind === CARD && after[index].balance < 0 && after[index].balance < balance
  ));
}

// Cómo quedan los datos al quitar una cuenta: lo suyo pasa a la principal. Lo que se movió entre
// las dos deja de tener sentido y se borra. El total y las demás cuentas no cambian.
export function mergeIntoMain({ settings, transactions }, accountId) {
  const toMain = (id) => (id === accountId ? MAIN_ACCOUNT_ID : id);
  const moveItem = (item) => (item.accountId === accountId ? withAccount(item, MAIN_ACCOUNT_ID) : item);
  const affected = transactions
    .filter((item) => [item.accountId, item.fromId, item.toId].includes(accountId))
    .map((item) => (isTransfer(item) ? { ...item, fromId: toMain(item.fromId), toId: toMain(item.toId) } : moveItem(item)));
  const isEmptyTransfer = (item) => isTransfer(item) && item.fromId === item.toId;
  return {
    settings: {
      ...settings,
      accounts: settings.accounts.filter(({ id }) => id !== accountId),
      fixedExpenses: settings.fixedExpenses.map(moveItem),
    },
    changed: affected.filter((item) => !isEmptyTransfer(item)),
    deletedIds: affected.filter(isEmptyTransfer).map(({ id }) => id),
  };
}
