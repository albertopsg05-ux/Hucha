// Los datos de la demostración tienen que servir cualquier día del año.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DEFAULT_CONCEPTS } from '../js/data/default-concepts.js';
import { createBackup, parseBackup } from '../js/data/backup.js';
import { buildDemoData } from '../js/demo/data.js';
import { accountsWithBalance, isTransfer } from '../js/logic/accounts.js';
import { calculateBudget } from '../js/logic/budget.js';
import { addDays, monthOf } from '../js/logic/dates.js';
import { dueCharges } from '../js/logic/fixed-expenses.js';
import { overspentDays } from '../js/logic/spending-limit.js';

const DAYS = Array.from({ length: 366 }, (_, index) => addDays('2030-01-01', index));

test('la demostración tiene sentido todos los días', () => {
  DAYS.forEach((today) => {
    const data = buildDemoData(today);
    const due = dueCharges(data.settings.fixedExpenses, today, 0);
    const state = {
      ...data,
      settings: { ...data.settings, fixedExpenses: due.fixedExpenses },
      transactions: [...data.transactions, ...due.transactions],
    };
    const plan = calculateBudget(state, today);
    assert.ok(due.transactions.length > 0, today);
    assert.ok(plan.budget >= 10000 && plan.budget <= 40000, `${today}: ${plan.budget}`);
    assert.equal(plan.shortfall, 0, today);
    assert.ok(data.transactions.every(({ date }) => date <= today && date >= data.settings.startDate), today);
    if (Number(today.slice(8)) >= 10) assert.ok(overspentDays(state, monthOf(today), today).size > 0, today);
    assert.ok(accountsWithBalance(state).every(({ balance }) => balance > 0), today);
    const conceptIds = [...DEFAULT_CONCEPTS, ...data.concepts].map(({ id }) => id);
    assert.ok(data.transactions.every((item) => isTransfer(item) || conceptIds.includes(item.conceptId)), today);
  });
});

test('la copia de la demostración se puede restaurar', () => {
  const data = buildDemoData('2030-05-17');
  assert.deepEqual(parseBackup(JSON.stringify(createBackup({ ...data, concepts: [...DEFAULT_CONCEPTS, ...data.concepts] }))).transactions, data.transactions);
});
