import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createBackup, parseBackup } from '../js/data/backup.js';
import { DEFAULT_CONCEPTS } from '../js/data/default-concepts.js';

const gym = { id: 'gym-1', name: 'Gimnasio', type: 'expense' };

const state = {
  settings: {
    id: 'main', startBalance: 100000, startDate: '2030-01-01', firstPayMonth: '2030-02', goalAmount: 120000,
    goalDate: '2030-12-31', monthlyPay: 10000, payDay: 1, refuelCost: 5000, refuelEveryDays: 45, lastRefuelDate: '',
    claudeMonthlyCost: 150, monthBudgets: { '2030-08': 12000 },
  },
  concepts: [...DEFAULT_CONCEPTS, gym],
  transactions: [{ id: 'a-1', type: 'expense', amount: 2000, conceptId: 'gym-1', date: '2030-01-05', note: 'Mes', createdAt: 1 }],
  profile: { id: 'profile', name: 'Marta', photo: 'data:image/jpeg;base64,AAAA' },
  apiKey: 'secreta',
  credit: { balance: 1, spent: 0, replies: 0 },
};

const change = (edit) => {
  const backup = structuredClone(createBackup(state));
  edit(backup);
  return JSON.stringify(backup);
};

test('restaura lo mismo que se guardó', () => {
  const { settings, concepts, transactions } = parseBackup(JSON.stringify(createBackup(state)));
  assert.deepEqual(settings, state.settings);
  assert.deepEqual(concepts, [gym]);
  assert.deepEqual(transactions, state.transactions);
});

test('admite copias anteriores al sueldo y rechaza un sueldo mal guardado', () => {
  assert.equal(parseBackup(JSON.stringify(createBackup(state))).settings.monthlySalary, undefined);
  const withSalary = { monthlySalary: 90000, salaryDay: 28, firstSalaryMonth: '2030-01' };
  assert.ok(parseBackup(change(({ settings }) => Object.assign(settings, withSalary))));
  assert.throws(() => parseBackup(change(({ settings }) => Object.assign(settings, withSalary, { salaryDay: 'x' }))));
});

test('la copia lleva el perfil, y las antiguas sin él siguen valiendo', () => {
  assert.deepEqual(parseBackup(change(() => {})).profile, { name: 'Marta', photo: 'data:image/jpeg;base64,AAAA' });
  assert.equal(parseBackup(change((backup) => { delete backup.profile; })).profile, null);
  ['https://otra.web/x.jpg', 'data:image/svg+xml;base64,AAAA', 'data:image/jpeg;base64,"><b>', 7].forEach((photo) => {
    assert.throws(() => parseBackup(change((backup) => { backup.profile.photo = photo; })));
  });
});

test('la copia no incluye la clave de API ni el crédito', () => {
  const backup = createBackup(state);
  assert.ok(!JSON.stringify(backup).includes('secreta'));
  assert.equal(backup.credit, undefined);
});

test('rechaza archivos que no son una copia válida', () => {
  [
    'hola',
    '{}',
    change((backup) => { backup.app = 'otra'; }),
    change((backup) => { backup.transactions[0].amount = '20'; }),
    change((backup) => { backup.transactions[0].conceptId = 'no-existe'; }),
    change((backup) => { backup.transactions[0].id = '"><img src=x>'; }),
    change((backup) => { backup.settings.goalDate = 'mañana'; }),
    change((backup) => { delete backup.settings.monthBudgets; }),
    change((backup) => { backup.settings.goalDate = '9999-12-31'; }),
    change((backup) => { backup.settings.startDate = ['2030-01-01']; }),
    change((backup) => { backup.transactions[0].date = '2030-02-31'; }),
    change((backup) => { backup.transactions[0].id = ['a-1']; }),
    change((backup) => { backup.transactions[0].note = 'x'.repeat(81); }),
    change((backup) => { backup.transactions[0].amount = 1e15; }),
  ].forEach((text) => assert.throws(() => parseBackup(text)));
});

test('rechaza las copias con identificadores repetidos', () => {
  const twice = (list) => list.push({ ...list[0] });
  const pending = { id: 'p1', name: 'Ana', amount: 500 };
  [
    change(({ transactions }) => twice(transactions)),
    change(({ concepts }) => concepts.push({ id: 'food', name: 'Otra comida', type: 'expense' })),
    change(({ settings }) => { settings.pendingMoney = [pending, pending]; }),
  ].forEach((text) => assert.throws(() => parseBackup(text), /datos incorrectos/));
});

test('descarta los campos que no conoce', () => {
  const { settings, transactions } = parseBackup(change((backup) => {
    backup.settings.value = 'clave-ajena';
    backup.transactions[0].extra = '<script>';
  }));
  assert.equal(settings.value, undefined);
  assert.equal(transactions[0].extra, undefined);
});

test('comprueba los gastos fijos y el dinero pendiente', () => {
  const fixed = { id: 'f1', name: 'Música', amount: 1000, conceptId: 'subscriptions', day: 5, nextMonth: '2030-02' };
  const pending = { id: 'p1', name: 'Ana', amount: 500 };
  const withLists = (fixedExpenses, pendingMoney = []) => change(({ settings }) => (
    Object.assign(settings, { fixedExpenses, pendingMoney, limitPeriod: 'week' })
  ));
  assert.deepEqual(parseBackup(withLists([{ ...fixed, x: 1 }], [pending])).settings.fixedExpenses, [fixed]);
  [
    withLists([{ ...fixed, conceptId: 'no-existe' }]),
    withLists([{ ...fixed, nextMonth: '2001-01' }]),
    withLists([{ ...fixed, day: 40 }]),
    withLists([], [{ ...pending, amount: '5' }]),
    withLists('x'),
    change(({ settings }) => { settings.limitPeriod = 'año'; }),
  ].forEach((text) => assert.throws(() => parseBackup(text)));
});

test('la copia guarda los iconos elegidos y rechaza los que no existen', () => {
  const fixed = { id: 'f-1', name: 'Música', amount: 500, conceptId: 'subscriptions', day: 3, nextMonth: '2030-02', icon: 'music', color: 'green' };
  const withStyles = (style, incomes) => change(({ settings }) => {
    settings.fixedExpenses = [{ ...fixed, ...style }];
    settings.incomeStyles = incomes;
  });
  const { settings } = parseBackup(withStyles({}, { pay: { icon: 'star', color: 'gold' } }));
  assert.deepEqual(settings.fixedExpenses, [fixed]);
  assert.deepEqual(settings.incomeStyles, { pay: { icon: 'star', color: 'gold' } });
  assert.throws(() => parseBackup(withStyles({ color: '"><b>' }, {})));
  assert.throws(() => parseBackup(withStyles({ icon: 'nada' }, {})));
  assert.throws(() => parseBackup(withStyles({}, { food: { icon: 'star', color: 'gold' } })));
});

test('la copia guarda las opciones elegidas, y las antiguas sin ellas siguen valiendo', () => {
  const options = { vehicle: false, fixed: true, pending: false, claude: true };
  const withOptions = (value) => change(({ settings }) => { settings.options = value; });
  assert.deepEqual(parseBackup(withOptions({ ...options, otra: true })).settings.options, options);
  assert.equal(parseBackup(change(() => {})).settings.options, undefined);
  [{ ...options, claude: 'sí' }, {}, null, 'x'].forEach((value) => assert.throws(() => parseBackup(withOptions(value))));
});
