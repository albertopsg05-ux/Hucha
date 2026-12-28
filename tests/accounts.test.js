// Cuentas y tarjetas: el total nunca cambia por repartir el dinero entre varias.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createBackup, parseBackup } from '../js/data/backup.js';
import { DEFAULT_CONCEPTS } from '../js/data/default-concepts.js';
import {
  accountsWithBalance, MAIN_ACCOUNT_ID, mergeIntoMain, overdrawnCard, withAccount,
} from '../js/logic/accounts.js';
import { calculateBudget, currentBalance } from '../js/logic/budget.js';
import { dueCharges } from '../js/logic/fixed-expenses.js';
import { suggestAccount } from '../js/logic/wallet-payments.js';

const TODAY = '2030-01-20';
const card = { id: 'card-1', name: 'Prepago', kind: 'card', startBalance: 1350, icon: 'card', color: 'gold' };
const savings = { id: 'savings-1', name: 'Ahorro', kind: 'account', startBalance: 20000, icon: 'star', color: 'default' };

const settings = {
  id: 'main', startBalance: 87000, startDate: '2030-01-01', firstPayMonth: '2030-02', goalAmount: 50000,
  goalDate: '2030-12-31', monthlyPay: 0, payDay: 1, monthlySalary: 0, salaryDay: 1, firstSalaryMonth: '',
  refuelCost: 0, refuelEveryDays: 45, lastRefuelDate: '', claudeMonthlyCost: 0, monthBudgets: {}, limitPeriod: 'month',
  fixedExpenses: [], pendingMoney: [], incomeStyles: {}, mainAccount: { name: 'Cuenta', icon: 'bank' },
  options: { vehicle: false, fixed: true, pending: true, accounts: true, claude: false }, accounts: [card, savings],
};
const base = { conceptId: 'food', date: '2030-01-10', note: '', createdAt: 1 };
const lunch = { ...base, id: 'e1', type: 'expense', amount: 1200, accountId: 'card-1' };
const dinner = { ...base, id: 'e2', type: 'expense', amount: 2000 };
const recharge = { id: 't1', type: 'transfer', amount: 5000, fromId: MAIN_ACCOUNT_ID, toId: 'card-1', date: '2030-01-09', note: '', createdAt: 1 };
const saving = { ...recharge, id: 't2', amount: 700, fromId: 'card-1', toId: 'savings-1' };

const stateWith = (transactions, changes = {}) => ({ settings: { ...settings, ...changes }, transactions });
const balances = (state) => Object.fromEntries(accountsWithBalance(state).map(({ id, balance }) => [id, balance]));

test('sin cuentas añadidas, la principal es el total', () => {
  const { accounts, mainAccount, ...old } = settings;
  const state = { settings: { ...old, options: { ...settings.options, accounts: undefined } }, transactions: [dinner] };
  assert.deepEqual(balances(state), { main: currentBalance(state) });
});

test('recargar mueve el dinero sin cambiar el total ni el presupuesto', () => {
  const before = stateWith([dinner]);
  const after = stateWith([dinner, recharge]);
  assert.deepEqual(balances(before), { main: 63650, 'card-1': 1350, 'savings-1': 20000 });
  assert.deepEqual(balances(after), { main: 58650, 'card-1': 6350, 'savings-1': 20000 });
  assert.equal(currentBalance(after), currentBalance(before));
  assert.deepEqual(calculateBudget(after, TODAY), calculateBudget(before, TODAY));
});

test('un gasto con la tarjeta sale de ella y cuenta una sola vez', () => {
  const state = stateWith([recharge, lunch]);
  assert.equal(balances(state)['card-1'], 5150);
  assert.equal(currentBalance(state), 87000 - 1200);
  assert.equal(calculateBudget(state, TODAY).spent, 1200);
});

test('una tarjeta no puede quedarse en negativo, pero una cuenta sí', () => {
  const spend = (accountId, amount) => withAccount({ ...lunch, id: 'new', amount }, accountId);
  const state = stateWith([recharge, lunch]);
  assert.equal(overdrawnCard(state, [spend('card-1', 5150)]), undefined);
  assert.equal(overdrawnCard(state, [spend('card-1', 5151)]).balance, 5150);
  assert.equal(overdrawnCard(state, [spend('card-1', 3000), { ...spend('card-1', 3000), id: 'new-2' }]).id, 'card-1');
  assert.equal(overdrawnCard(state, [spend('savings-1', 90000)]), undefined);
  // Al editar se descuenta lo que ya estaba apuntado
  assert.equal(overdrawnCard(state, [{ ...lunch, amount: 6350 }], lunch), undefined);
  assert.equal(overdrawnCard(state, [{ ...lunch, amount: 6351 }], lunch).id, 'card-1');
  // Si ya está en negativo se puede mejorar
  const overdrawn = stateWith([{ ...lunch, amount: 9000 }]);
  assert.equal(overdrawnCard(overdrawn, [{ ...recharge, amount: 100 }]), undefined);
});

test('al quitar una cuenta su dinero vuelve a la principal y las demás no cambian', () => {
  const state = stateWith([recharge, saving, lunch, dinner], {
    fixedExpenses: [{ id: 'f1', name: 'Música', amount: 500, conceptId: 'subscriptions', day: 5, nextMonth: '2030-02', accountId: 'card-1' }],
  });
  const { settings: merged, changed, deletedIds } = mergeIntoMain(state, 'card-1');
  assert.deepEqual(deletedIds, ['t1']);
  assert.deepEqual(changed.map(({ id }) => id).sort(), ['e1', 't2']);
  assert.equal(merged.fixedExpenses[0].accountId, undefined);
  const kept = state.transactions.filter(({ id }) => ![...deletedIds, 'e1', 't2'].includes(id));
  const after = { settings: merged, transactions: [...kept, ...changed] };
  assert.equal(currentBalance(after), currentBalance(state));
  assert.equal(balances(after)['savings-1'], balances(state)['savings-1']);
  assert.deepEqual(balances(after), { main: balances(state).main + balances(state)['card-1'], 'savings-1': 20700 });
});

test('quitar la opción y volver a añadirla no pierde nada', () => {
  const transactions = [recharge, lunch];
  const hidden = stateWith(transactions, { options: { ...settings.options, accounts: false } });
  assert.deepEqual(balances(hidden), { main: currentBalance(stateWith(transactions)) });
  assert.equal(balances(stateWith(transactions))['card-1'], 5150);
});

test('un gasto fijo se apunta en su tarjeta', () => {
  const expense = { id: 'f1', name: 'Música', amount: 500, conceptId: 'subscriptions', day: 5, nextMonth: '2030-01' };
  assert.equal(dueCharges([{ ...expense, accountId: 'card-1' }], TODAY, 1).transactions[0].accountId, 'card-1');
  assert.ok(!('accountId' in dueCharges([expense], TODAY, 1).transactions[0]));
});

test('los pagos importados proponen la tarjeta de la última vez', () => {
  const paid = { ...lunch, id: 'wallet-1', createdAt: 5 };
  assert.equal(suggestAccount([paid, dinner], settings), 'card-1');
  assert.equal(suggestAccount([dinner], settings), MAIN_ACCOUNT_ID);
  assert.equal(suggestAccount([paid], { ...settings, accounts: [] }), MAIN_ACCOUNT_ID);
});

const backupOf = (state) => createBackup({ ...state, concepts: DEFAULT_CONCEPTS, profile: { name: '', photo: null } });

test('la copia guarda y recupera cuentas, tarjetas y traspasos', () => {
  const state = stateWith([recharge, saving, lunch, dinner]);
  const backup = backupOf(state);
  assert.equal(backup.version, 2);
  const restored = parseBackup(JSON.stringify(backup));
  assert.deepEqual(restored.settings, state.settings);
  assert.deepEqual(restored.transactions, state.transactions);
  assert.equal(backupOf(stateWith([dinner], { accounts: [] })).version, 1);
});

test('admite copias de la 0.22, sin cuentas ni su opción', () => {
  const { accounts, mainAccount, ...old } = settings;
  const { accounts: option, ...options } = settings.options;
  const restored = parseBackup(JSON.stringify(backupOf({ settings: { ...old, options }, transactions: [dinner] })));
  assert.deepEqual(restored.settings, { ...old, options });
  assert.deepEqual(restored.transactions, [dinner]);
});

test('rechaza copias con cuentas o traspasos imposibles', () => {
  const change = (edit) => {
    const backup = structuredClone(backupOf(stateWith([recharge, lunch])));
    edit(backup);
    return () => parseBackup(JSON.stringify(backup));
  };
  assert.ok(change(() => {})());
  [
    ({ settings: { accounts } }) => { accounts[0].id = 'main'; },
    ({ settings: { accounts } }) => { accounts[1].id = accounts[0].id; },
    ({ settings: { accounts } }) => { accounts[0].id = '"><b>'; },
    ({ settings: { accounts } }) => { accounts[0].kind = 'otra'; },
    ({ settings: { accounts } }) => { accounts[0].startBalance = 1.5; },
    ({ settings: { accounts } }) => { accounts.length = 0; },
    (backup) => { backup.settings.accounts = 'x'; },
    (backup) => { backup.settings.mainAccount = { name: 7 }; },
    ({ transactions }) => { transactions[0].toId = 'main'; },
    ({ transactions }) => { transactions[0].fromId = 'no-existe'; },
    ({ transactions }) => { transactions[0].amount = -1; },
    ({ transactions }) => { transactions[1].accountId = 'no-existe'; },
  ].forEach((edit, index) => assert.throws(change(edit), undefined, `caso ${index}`));
});
