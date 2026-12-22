// Pruebas de gastos fijos, límite y aviso de copia, con cifras inventadas.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DEFAULT_CONCEPTS } from '../js/data/default-concepts.js';
import { isBackupDue } from '../js/logic/backup-reminder.js';
import { calculateBudget } from '../js/logic/budget.js';
import { sortByUse } from '../js/logic/concepts.js';
import { dueCharges, firstChargeMonth, upcomingCharges } from '../js/logic/fixed-expenses.js';
import { overspentDays, spendingLimit } from '../js/logic/spending-limit.js';

const TODAY = '2030-01-16'; // miércoles
const music = { id: 'music', name: 'Música', amount: 1000, conceptId: 'subscriptions', day: 31, nextMonth: '2030-01' };
const settings = {
  startBalance: 131000, startDate: '2030-01-01', goalAmount: 100000, goalDate: '2030-01-31',
  monthlyPay: 0, payDay: 1, firstPayMonth: '2030-02', monthlySalary: 0, salaryDay: 1, firstSalaryMonth: '',
  refuelCost: 0, refuelEveryDays: 45, lastRefuelDate: '', claudeMonthlyCost: 0, monthBudgets: {},
  fixedExpenses: [], pendingMoney: [], limitPeriod: 'month',
};
const expense = (amount, date, more = {}) => ({ id: date, type: 'expense', amount, conceptId: 'food', date, note: '', createdAt: 0, ...more });

test('un gasto fijo se apunta una vez por mes, también los atrasados', () => {
  const { transactions, fixedExpenses } = dueCharges([music], '2030-03-05', 0);
  assert.deepEqual(transactions.map(({ date }) => date), ['2030-01-31', '2030-02-28']);
  assert.equal(fixedExpenses[0].nextMonth, '2030-03');
  assert.equal(dueCharges(fixedExpenses, '2030-03-05', 0).transactions.length, 0);
});

test('si el día ya ha pasado, empieza el mes que viene', () => {
  assert.equal(firstChargeMonth(10, TODAY), '2030-02');
  assert.equal(firstChargeMonth(16, TODAY), '2030-01');
});

test('los gastos fijos bajan el presupuesto una sola vez', () => {
  const budget = (transactions, fixedExpenses) => calculateBudget({ settings: { ...settings, fixedExpenses }, transactions }, '2030-01-31');
  const before = budget([], [music]);
  const { transactions, fixedExpenses } = dueCharges([music], '2030-01-31', 0);
  const after = budget(transactions, fixedExpenses);
  assert.equal(before.budget, 30000);
  assert.equal(after.budget, 30000);
  assert.equal(after.spent, 0);
  assert.equal(upcomingCharges({ ...settings, fixedExpenses }).length, 0);
});

test('el límite diario y el semanal reparten lo que queda del mes', () => {
  const limitOf = (limitPeriod, transactions) => {
    const state = { settings: { ...settings, limitPeriod }, transactions };
    return spendingLimit(state, calculateBudget(state, TODAY), TODAY);
  };
  // 310 € en enero. Antes de hoy se han gastado 150: quedan 160 € para 16 días
  const spent = [expense(14000, '2030-01-05'), expense(1000, '2030-01-15'), expense(300, TODAY)];
  assert.deepEqual(limitOf('day', spent), { period: 'day', limit: 1000, spent: 300, remaining: 700 });
  // El lunes 14 quedaban 170 € para 18 días, y la semana tiene 7
  assert.deepEqual(limitOf('week', spent), { period: 'week', limit: 6611, spent: 1300, remaining: 5311 });
  assert.equal(limitOf('month', spent).limit, 31000);
  assert.equal(limitOf('day', [expense(40000, '2030-01-05')]).limit, 0);
});

test('avisa de la copia a los 15 días', () => {
  const state = { settings, transactions: [expense(1, TODAY)], lastBackup: null };
  assert.equal(isBackupDue(state, '2030-01-15'), false);
  assert.equal(isBackupDue(state, '2030-01-16'), true);
  assert.equal(isBackupDue({ ...state, lastBackup: '2030-01-10' }, '2030-01-16'), false);
  assert.equal(isBackupDue({ ...state, transactions: [] }, '2030-02-16'), false);
});

test('los conceptos más usados van primero', () => {
  const sorted = sortByUse(DEFAULT_CONCEPTS, [expense(1, TODAY), expense(1, TODAY), expense(1, TODAY, { conceptId: 'travel' })]);
  assert.deepEqual(sorted.slice(0, 3).map(({ id }) => id), ['food', 'travel', 'outings']);
});

test('marca los días que superan el límite diario, y solo con ese límite', () => {
  // 310 € para 31 días: el día 5 se gastan 50 € y el límite era de 11,48 €; el 15, 5 € de 15,29 €
  const transactions = [expense(5000, '2030-01-05'), expense(500, '2030-01-15')];
  const daysWith = (limitPeriod) => [...overspentDays({ settings: { ...settings, limitPeriod }, transactions }, '2030-01', TODAY)];
  assert.deepEqual(daysWith('day'), ['2030-01-05']);
  assert.deepEqual(daysWith('week'), []);
  assert.deepEqual(daysWith('month'), []);
});
