// Quitar una opción deja de contarla sin borrar sus datos.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { calculateBudget } from '../js/logic/budget.js';
import { resumeCharges } from '../js/logic/fixed-expenses.js';
import { optionsOfOldBackup } from '../js/logic/options.js';

const TODAY = '2030-01-10';
const ALL = { vehicle: true, fixed: true, pending: true, claude: true };

const settings = {
  startBalance: 200000, startDate: '2030-01-01', goalAmount: 100000, goalDate: '2030-04-30',
  monthlyPay: 0, payDay: 1, firstPayMonth: '2030-02', monthlySalary: 0, salaryDay: 1, firstSalaryMonth: '',
  refuelCost: 5000, refuelEveryDays: 30, lastRefuelDate: '', claudeMonthlyCost: 150, monthBudgets: {},
  fixedExpenses: [{ id: 'f1', name: 'Música', amount: 1000, conceptId: 'subscriptions', day: 5, nextMonth: '2030-02' }],
};

const planWith = (options) => calculateBudget({ settings: { ...settings, options }, transactions: [] }, TODAY);

test('sin opciones guardadas se cuenta todo, como antes de poder elegir', () => {
  assert.deepEqual(planWith(undefined), planWith(ALL));
});

test('al quitar una opción, su dinero apartado vuelve al presupuesto', () => {
  [['vehicle', 'fuelReserve'], ['fixed', 'fixedReserve'], ['claude', 'claudeReserve']].forEach(([name, reserve]) => {
    const plan = planWith({ ...ALL, [name]: false });
    assert.ok(planWith(ALL)[reserve] > 0, name);
    assert.equal(plan[reserve], 0, name);
    assert.ok(plan.budget > planWith(ALL).budget || name === 'claude', name);
  });
});

test('al volver a añadir los gastos fijos no se apuntan los meses de en medio', () => {
  const [late, future] = resumeCharges([{ day: 5, nextMonth: '2029-10' }, { day: 20, nextMonth: '2030-03' }], TODAY);
  assert.equal(late.nextMonth, '2030-02');
  assert.equal(future.nextMonth, '2030-03');
});

test('de una copia antigua se deduce qué se usaba, sin quitar nada de lo que hay', () => {
  const manual = { refuelCost: 5000, claudeMonthlyCost: 0 };
  assert.deepEqual(optionsOfOldBackup(manual), { ...ALL, claude: false });
  assert.deepEqual(optionsOfOldBackup({ refuelCost: 0, claudeMonthlyCost: 0 }), { ...ALL, vehicle: false, claude: false });
  assert.deepEqual(optionsOfOldBackup(manual, ALL), ALL);
});
