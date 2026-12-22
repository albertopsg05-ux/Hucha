// Pruebas de la paga y el sueldo, con cifras inventadas.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { calculateBudget } from '../js/logic/budget.js';
import { dateInMonth } from '../js/logic/dates.js';
import { firstSalaryMonth, pendingIncomes } from '../js/logic/incomes.js';

const TODAY = '2030-01-10';

const settings = {
  startBalance: 100000, startDate: '2030-01-01', goalAmount: 100000, goalDate: '2030-03-15',
  monthlyPay: 0, payDay: 1, firstPayMonth: '2030-02',
  monthlySalary: 50000, salaryDay: 31, firstSalaryMonth: '2030-01',
  refuelCost: 0, refuelEveryDays: 45, lastRefuelDate: '', claudeMonthlyCost: 0, monthBudgets: {}, fixedExpenses: [],
};

const pending = (changes = {}, transactions = []) => (
  pendingIncomes({ settings: { ...settings, ...changes }, transactions }, TODAY)
    .map(({ conceptId, date }) => `${conceptId} ${date}`)
);

test('el sueldo del día 31 llega el último día de los meses cortos', () => {
  assert.equal(dateInMonth('2030-02', 31), '2030-02-28');
  assert.equal(dateInMonth('2030-02', 5), '2030-02-05');
});

test('solo cuenta lo que llega antes de la meta', () => {
  assert.deepEqual(pending(), ['job 2030-01-31', 'job 2030-02-28']);
});

test('la paga y el sueldo van juntos, por fecha', () => {
  assert.deepEqual(pending({ monthlyPay: 1000 }), ['job 2030-01-31', 'pay 2030-02-01', 'job 2030-02-28', 'pay 2030-03-01']);
});

test('sin sueldo ni paga no hay nada pendiente', () => {
  assert.deepEqual(pending({ monthlySalary: 0 }), []);
});

test('cobrar el sueldo no cambia el presupuesto', () => {
  const salary = { id: 'x', type: 'income', amount: 50000, conceptId: 'job', date: TODAY, note: '', createdAt: 0 };
  assert.deepEqual(pending({}, [salary]), ['job 2030-02-28']);
  const budget = (transactions) => calculateBudget({ settings, transactions }, TODAY).budget;
  assert.equal(budget([salary]), budget([]));
  assert.ok(budget([]) > 0);
});

test('el sueldo de este mes se cuenta solo si aún no ha llegado', () => {
  assert.equal(firstSalaryMonth(28, TODAY), '2030-01');
  assert.equal(firstSalaryMonth(5, TODAY), '2030-02');
  assert.equal(firstSalaryMonth(10, TODAY), '2030-02');
});
