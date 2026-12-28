// Cifras del Perfil: cómo ha ido desde que se empezó a usar la app.
import { isTransfer } from './accounts.js';
import { currentBalance } from './budget.js';
import { addDays, addMonths, daysBetween, LAST_DATE, monthOf, monthsBetween } from './dates.js';
import { groupExpensesByConcept, netTotal, totalExpenses } from './summary.js';

// Con menos días, un solo ingreso o gasto grande cambiaría toda la previsión
const MIN_DAYS_TO_FORECAST = 30;

export function progressSummary({ settings, transactions }, today) {
  const months = monthsBetween(monthOf(settings.startDate), monthOf(today)).length;
  return {
    saved: netTotal(transactions),
    monthlyAverage: Math.round(totalExpenses(transactions) / Math.max(1, months)),
    topConceptId: groupExpensesByConcept(transactions)[0]?.conceptId ?? null,
    count: transactions.filter((transaction) => !isTransfer(transaction)).length,
  };
}

// Cuándo se llegaría a la meta ahorrando al ritmo que se lleva.
// status: 'reached' | 'early' (faltan datos) | 'never' (no se ahorra) | 'forecast', con su mes
export function goalForecast(state, today) {
  const { settings, transactions } = state;
  const missing = settings.goalAmount - currentBalance(state);
  if (missing <= 0) return { status: 'reached' };

  const days = daysBetween(settings.startDate, today);
  if (days < MIN_DAYS_TO_FORECAST) return { status: 'early' };

  const saved = netTotal(transactions);
  const daysLeft = saved > 0 ? Math.ceil((missing * days) / saved) : Infinity;
  if (daysLeft > daysBetween(today, LAST_DATE)) return { status: 'never' };
  return { status: 'forecast', month: monthOf(addDays(today, daysLeft)) };
}

// Gasto de los últimos meses, sin contar los anteriores a usar la app
export function recentMonths({ settings, transactions }, today, count) {
  const current = monthOf(today);
  const start = monthOf(settings.startDate);
  const oldest = addMonths(current, 1 - count);
  return monthsBetween(oldest > start ? oldest : start, current).map((month) => ({
    month,
    total: totalExpenses(transactions.filter(({ date }) => monthOf(date) === month)),
  }));
}
