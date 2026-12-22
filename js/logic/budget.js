// Plan mensual: reparte entre los meses lo que se puede gastar sin perder la meta de ahorro.
import { addDays, daysBetween, firstDayOf, lastDayOf, monthOf, monthsBetween, nextMonth } from './dates.js';
import { netTotal, totalExpenses } from './summary.js';
import { CLAUDE_CONCEPT_ID, FUEL_CONCEPT_ID, PAY_CONCEPT_ID, RESERVED_CONCEPT_IDS } from '../data/default-concepts.js';

const later = (a, b) => (a > b ? a : b);
const earlier = (a, b) => (a < b ? a : b);
const roundDownToEuro = (cents) => Math.max(0, Math.floor(cents / 100) * 100);

export const currentBalance = ({ settings, transactions }) => settings.startBalance + netTotal(transactions);

// Meses hasta la meta en los que todavía falta por cobrar la paga
export function pendingPayMonths({ settings, transactions }, today) {
  const paidMonths = new Set(
    transactions.filter(({ conceptId }) => conceptId === PAY_CONCEPT_ID).map(({ date }) => monthOf(date)),
  );
  const first = later(settings.firstPayMonth, monthOf(today));
  return monthsBetween(first, monthOf(settings.goalDate)).filter((month) => !paidMonths.has(month));
}

// Fechas previstas de repostaje desde hoy hasta la meta
export function upcomingRefuels({ settings, transactions }, today) {
  const { refuelCost, refuelEveryDays, lastRefuelDate, startDate, goalDate } = settings;
  if (refuelCost === 0) return [];

  const recorded = transactions.filter(({ conceptId }) => conceptId === FUEL_CONCEPT_ID).map(({ date }) => date);
  const lastRefuel = recorded.sort().at(-1) ?? (lastRefuelDate || startDate);

  const dates = [];
  let date = later(addDays(lastRefuel, refuelEveryDays), today);
  while (date <= goalDate) {
    dates.push(date);
    date = addDays(date, refuelEveryDays);
  }
  return dates;
}

// Lo que falta por pagar de la API de Claude: el total previsto menos las compras ya apuntadas
export function claudeReserve({ settings, transactions }) {
  const months = monthsBetween(monthOf(settings.startDate), monthOf(settings.goalDate)).length;
  const paid = totalExpenses(transactions.filter(({ conceptId }) => conceptId === CLAUDE_CONCEPT_ID));
  return Math.max(0, months * settings.claudeMonthlyCost - paid);
}

// Meses del plan con sus días y, si se ha fijado a mano, su importe
function plannedMonths({ goalDate, startDate, monthBudgets }, currentMonth) {
  return monthsBetween(currentMonth, monthOf(goalDate)).map((month) => {
    const start = later(firstDayOf(month), startDate);
    const end = earlier(lastDayOf(month), goalDate);
    return { month, days: daysBetween(start, end) + 1, fixedAmount: monthBudgets[month] ?? null };
  });
}

// Los meses fijados conservan su importe; el resto se reparte según los días de cada mes
function shareOut(months, available) {
  const automatic = months.filter(({ fixedAmount }) => fixedAmount === null);
  const automaticDays = automatic.reduce((total, { days }) => total + days, 0);
  const fixedTotal = months.reduce((total, { fixedAmount }) => total + fixedAmount, 0);
  return months.map(({ month, days, fixedAmount }) => ({
    month,
    isFixed: fixedAmount !== null,
    amount: fixedAmount ?? roundDownToEuro(((available - fixedTotal) * days) / automaticDays),
  }));
}

// Devuelve null si la fecha de la meta ya ha pasado
export function calculateBudget(state, today) {
  const { settings, transactions } = state;
  if (settings.goalDate < today) return null;

  const currentMonth = monthOf(today);
  const refuels = upcomingRefuels(state, today);
  const fuelReserve = refuels.length * settings.refuelCost;
  const pendingPay = pendingPayMonths(state, today).length * settings.monthlyPay;
  const spent = totalExpenses(transactions.filter(
    ({ conceptId, date }) => !RESERVED_CONCEPT_IDS.includes(conceptId) && monthOf(date) === currentMonth,
  ));

  // Se suma lo ya gastado este mes para que su presupuesto no baje con cada gasto
  const available = currentBalance(state) + pendingPay + spent
    - settings.goalAmount - fuelReserve - claudeReserve(state);

  const months = plannedMonths(settings, currentMonth);
  const [current] = shareOut(months, available);
  // Si este mes se gasta de más, la diferencia se reparte entre los siguientes
  const upcomingMonths = shareOut(months.slice(1), available - Math.max(current.amount, spent));
  const planned = Math.max(current.amount, spent)
    + upcomingMonths.reduce((total, { amount }) => total + amount, 0);

  return {
    month: currentMonth,
    budget: current.amount,
    isFixed: current.isFixed,
    spent,
    remaining: current.amount - spent,
    shortfall: Math.max(0, planned - available),
    refuels,
    fuelReserve,
    claudeReserve: claudeReserve(state),
    upcomingMonths,
  };
}

// Mes en el que empezar a contar pagas al configurar la app: el saldo ya incluye la de este mes
export const defaultFirstPayMonth = (today) => nextMonth(monthOf(today));
