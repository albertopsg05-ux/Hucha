// Pruebas de los cálculos, con cifras inventadas.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { calculateBudget, claudeReserve, currentBalance, upcomingRefuels } from '../js/logic/budget.js';
import { pendingIncomes } from '../js/logic/incomes.js';

const TODAY = '2030-01-10';

const settings = {
  startBalance: 100000,
  startDate: '2030-01-01',
  goalAmount: 120000,
  goalDate: '2030-04-30',
  monthlyPay: 10000,
  payDay: 1,
  firstPayMonth: '2030-02',
  monthlySalary: 0,
  salaryDay: 1,
  firstSalaryMonth: '',
  refuelCost: 0,
  refuelEveryDays: 30,
  lastRefuelDate: '',
  claudeMonthlyCost: 0,
  monthBudgets: {},
  fixedExpenses: [],
};

const transaction = (changes) => ({
  id: 'x', type: 'expense', amount: 1000, conceptId: 'outings', date: TODAY, note: '', createdAt: 0, ...changes,
});

const plan = (transactions, changes = {}, today = TODAY) => (
  calculateBudget({ settings: { ...settings, ...changes }, transactions }, today)
);

const totalPlanned = ({ budget, upcomingMonths }) => (
  budget + upcomingMonths.reduce((total, { amount }) => total + amount, 0)
);

test('reparte lo disponible sin pasarse de lo que permite la meta', () => {
  // 1.000 € + 3 pagas de 100 € - 1.200 € de meta = 100 €
  const result = plan([]);
  assert.ok(totalPlanned(result) <= 10000);
  assert.ok(totalPlanned(result) > 10000 - 400); // se redondea cada mes al euro
  assert.equal(result.shortfall, 0);
});

test('un gasto no cambia el presupuesto del mes, solo lo que queda', () => {
  const result = plan([transaction()]);
  assert.equal(result.budget, plan([]).budget);
  assert.equal(result.remaining, result.budget - 1000);
});

test('pasarse un mes baja los siguientes', () => {
  const result = plan([transaction({ amount: 5000 })]);
  assert.ok(result.remaining < 0);
  assert.ok(result.upcomingMonths[0].amount < plan([]).upcomingMonths[0].amount);
  assert.equal(result.shortfall, 0);
});

test('avisa de lo que falta si no se llega a la meta', () => {
  assert.equal(plan([], { goalAmount: 150000 }).shortfall, 20000);
  assert.equal(plan([transaction({ amount: 15000 })]).shortfall, 5000);
});

test('una paga cobrada deja de estar pendiente y no cambia lo disponible', () => {
  const pay = transaction({ type: 'income', conceptId: 'pay', amount: 10000, date: '2030-02-01' });
  assert.deepEqual(
    pendingIncomes({ settings, transactions: [pay] }, '2030-02-02').map(({ date }) => date),
    ['2030-03-01', '2030-04-01'],
  );
  assert.equal(plan([pay], {}, '2030-02-02').budget, plan([], {}, '2030-02-02').budget);
});

test('el combustible se aparta y no cuenta como gasto del mes', () => {
  const withFuel = { refuelCost: 2000 };
  assert.deepEqual(
    upcomingRefuels({ settings: { ...settings, ...withFuel }, transactions: [] }, TODAY),
    ['2030-01-31', '2030-03-02', '2030-04-01'],
  );
  assert.equal(plan([], withFuel).fuelReserve, 6000);
  assert.equal(plan([transaction({ conceptId: 'fuel', amount: 2000 })], withFuel).spent, 0);
});

test('el saldo suma ingresos y resta gastos', () => {
  const transactions = [transaction(), transaction({ type: 'income', amount: 2500 })];
  assert.equal(currentBalance({ settings, transactions }), 101500);
});

test('sin plan cuando la fecha de la meta ya ha pasado', () => {
  assert.equal(plan([], {}, '2030-05-01'), null);
});

test('un mes fijado mantiene su importe y los demás se adaptan', () => {
  const result = plan([], { monthBudgets: { '2030-03': 6000 } });
  const march = result.upcomingMonths.find(({ month }) => month === '2030-03');
  assert.deepEqual(march, { month: '2030-03', amount: 6000, isFixed: true });
  assert.ok(result.budget < plan([]).budget);
  assert.ok(totalPlanned(result) <= 10000);
  assert.equal(result.shortfall, 0);
});

test('avisa si los meses fijados no caben en el plan', () => {
  assert.equal(plan([], { monthBudgets: { '2030-03': 15000 } }).shortfall, 5000);
});

test('se puede fijar el mes actual', () => {
  const result = plan([], { monthBudgets: { '2030-01': 0 } });
  assert.equal(result.budget, 0);
  assert.equal(result.isFixed, true);
});

test('comprar saldo de Claude gasta su reserva, no el presupuesto', () => {
  const withClaude = { claudeMonthlyCost: 200 };
  const purchase = transaction({ conceptId: 'claude', amount: 500 });
  // 4 meses de 2 € son 8 €; tras comprar 5 € quedan 3 €
  assert.equal(plan([], withClaude).claudeReserve, 800);
  assert.equal(plan([purchase], withClaude).claudeReserve, 300);
  assert.equal(plan([purchase], withClaude).budget, plan([], withClaude).budget);
  assert.equal(plan([purchase], withClaude).spent, 0);
  assert.equal(claudeReserve({
    settings: { ...settings, ...withClaude },
    transactions: [transaction({ conceptId: 'claude', amount: 2000 })],
  }), 0);
});
