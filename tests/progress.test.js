// Pruebas de las cifras del Perfil, inventadas.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { goalForecast, progressSummary, recentMonths } from '../js/logic/progress.js';

const settings = { startBalance: 100000, startDate: '2030-01-01', goalAmount: 160000 };
const move = (type, amount, date, conceptId = 'food') => ({ type, amount, date, conceptId, createdAt: 0 });
const transactions = [
  move('income', 40000, '2030-01-01', 'pay'),
  move('expense', 6000, '2030-01-15', 'outings'),
  move('expense', 4000, '2030-02-10'),
];
const state = { settings, transactions };

test('resume lo ahorrado, el gasto medio y el concepto principal', () => {
  assert.deepEqual(progressSummary(state, '2030-02-20'), {
    saved: 30000, monthlyAverage: 5000, topConceptId: 'outings', count: 3,
  });
  assert.equal(progressSummary({ settings, transactions: [] }, '2030-01-01').topConceptId, null);
});

test('calcula cuándo se llega a la meta al ritmo que se lleva', () => {
  // 300 € en 59 días y faltan 300 €: otros 59 días
  assert.deepEqual(goalForecast(state, '2030-03-01'), { status: 'forecast', month: '2030-04' });
});

test('no hace previsiones sin datos, sin ahorro o con la meta cumplida', () => {
  assert.equal(goalForecast(state, '2030-01-20').status, 'early');
  assert.equal(goalForecast({ settings, transactions: [] }, '2030-03-01').status, 'never');
  assert.equal(goalForecast({ settings: { ...settings, goalAmount: 1 }, transactions }, '2030-03-01').status, 'reached');
});

test('los últimos meses no incluyen los anteriores a usar la app', () => {
  assert.deepEqual(recentMonths(state, '2030-02-20', 3), [
    { month: '2030-01', total: 6000 }, { month: '2030-02', total: 4000 },
  ]);
  assert.equal(recentMonths(state, '2030-06-01', 3).length, 3);
});
