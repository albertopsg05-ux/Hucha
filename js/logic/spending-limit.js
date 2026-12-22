// Límite de gasto por mes, semana o día. Los tres salen del presupuesto del mes: lo que queda se
// reparte entre los días que faltan, así que gastar de menos sube el límite de los siguientes.
import { calculateBudget, isFreeExpense } from './budget.js';
import { addDays, daysBetween, firstDayOf, lastDayOf, weekdayOf } from './dates.js';
import { totalExpenses } from './summary.js';

export const LIMIT_PERIODS = ['month', 'week', 'day'];

const daysIn = (first, last) => daysBetween(first, last) + 1;
const latest = (...dates) => dates.sort().at(-1);
const earliest = (...dates) => dates.sort()[0];

// plan es el resultado de calculateBudget
export function spendingLimit({ settings, transactions }, plan, today) {
  const period = settings.limitPeriod;
  if (period === 'month') return { period, limit: plan.budget, spent: plan.spent, remaining: plan.remaining };

  const monthEnd = earliest(lastDayOf(plan.month), settings.goalDate);
  const monday = addDays(today, -weekdayOf(today));
  // La semana se corta con el mes, porque cada mes tiene su presupuesto
  const start = period === 'day' ? today : latest(monday, firstDayOf(plan.month), settings.startDate);
  const end = period === 'day' ? today : earliest(addDays(monday, 6), monthEnd);

  const expenses = transactions.filter((transaction) => isFreeExpense(transaction, plan.month));
  const spentBefore = totalExpenses(expenses.filter(({ date }) => date < start));
  const spent = totalExpenses(expenses.filter(({ date }) => date >= start && date <= end));
  const available = Math.max(0, plan.budget - spentBefore);
  const limit = Math.floor((available * daysIn(start, end)) / daysIn(start, monthEnd));
  return { period, limit, spent, remaining: limit - spent };
}

// Días de un mes en los que se superó el límite diario. Con otro límite no se marca ninguno.
// El límite de cada día se calcula como estaba entonces, sin los movimientos posteriores.
export function overspentDays({ settings, transactions }, month, today) {
  if (settings.limitPeriod !== 'day') return new Set();

  const dates = transactions
    .filter((transaction) => isFreeExpense(transaction, month))
    .map(({ date }) => date)
    .filter((date) => date >= settings.startDate && date <= today);

  return new Set([...new Set(dates)].filter((day) => {
    // Los gastos fijos posteriores se dejan: aquel día ya tenían su dinero apartado
    const known = transactions.filter(({ date, fixedId }) => date <= day || fixedId);
    const state = { settings, transactions: known };
    const plan = calculateBudget(state, day);
    return plan !== null && spendingLimit(state, plan, day).remaining < 0;
  }));
}
