// Pruebas de los límites, con cifras inventadas.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  bestPossibleBalance, exceedsMaxBalance, isBalanceInRange, isPositiveAmount, lastGoalDate, MAX_AMOUNT,
} from '../js/logic/limits.js';

const TODAY = '2030-01-10';

const stateWith = (changes = {}) => ({
  settings: {
    startBalance: 50000, startDate: TODAY, goalAmount: 100000, goalDate: '2030-04-30',
    monthlyPay: 10000, payDay: 1, firstPayMonth: '2030-02', monthlySalary: 0, salaryDay: 1, firstSalaryMonth: '', ...changes,
  },
  transactions: [],
});

test('el saldo y los importes llegan hasta 10.000 €', () => {
  assert.equal(MAX_AMOUNT, 10000 * 100);
  assert.ok(isBalanceInRange(MAX_AMOUNT) && isPositiveAmount(MAX_AMOUNT));
  assert.ok(!isBalanceInRange(MAX_AMOUNT + 1) && !isPositiveAmount(MAX_AMOUNT + 1));
  assert.ok(!isPositiveAmount(0) && !isPositiveAmount(null) && !isBalanceInRange(null));
});

test('la meta es a cinco años como máximo', () => {
  assert.equal(lastGoalDate(TODAY), '2035-01-10');
  assert.equal(lastGoalDate('2028-02-29'), '2033-02-28');
});

test('un ingreso no puede dejar el saldo por encima del máximo', () => {
  const state = stateWith({ startBalance: MAX_AMOUNT - 1000 });
  assert.ok(!exceedsMaxBalance(state, { type: 'income', amount: 1000 }));
  assert.ok(exceedsMaxBalance(state, { type: 'income', amount: 1001 }));
  assert.ok(!exceedsMaxBalance(state, { type: 'expense', amount: 5000 }));
});

test('al editar un ingreso solo cuenta la diferencia', () => {
  const previous = { type: 'income', amount: 5000 };
  const state = { ...stateWith({ startBalance: MAX_AMOUNT - 5000 }), transactions: [previous] };
  assert.ok(!exceedsMaxBalance(state, { type: 'income', amount: 4000 }, previous));
  assert.ok(exceedsMaxBalance(state, { type: 'income', amount: 5001 }, previous));
});

test('calcula lo máximo que se puede tener en la fecha de la meta', () => {
  assert.equal(bestPossibleBalance(stateWith(), TODAY), 50000 + 3 * 10000);
  assert.equal(bestPossibleBalance(stateWith({ monthlyPay: 0 }), TODAY), null);
});
