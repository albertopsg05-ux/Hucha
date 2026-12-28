// Gastos fijos de cada mes, como una suscripción: se apuntan solos el día que toca.
// Cada uno guarda en nextMonth el próximo mes que falta por apuntar.
import { dateInMonth, monthOf, monthsBetween, nextMonth } from './dates.js';
import { activeFixedExpenses } from './options.js';

// Si el día de este mes ya ha pasado, ese pago ya está descontado del saldo
export function firstChargeMonth(day, today) {
  const month = monthOf(today);
  return dateInMonth(month, day) >= today ? month : nextMonth(month);
}

// Pagos que faltan desde nextMonth hasta una fecha, incluida
const chargesUntil = (lastDate) => ({ id, name, amount, conceptId, accountId, day, nextMonth: start }) => (
  monthsBetween(start, monthOf(lastDate))
    .map((month) => ({ id, name, amount, conceptId, month, date: dateInMonth(month, day), ...(accountId && { accountId }) }))
    .filter(({ date }) => date <= lastDate)
);

export const upcomingCharges = (settings) => (
  activeFixedExpenses(settings).flatMap(chargesUntil(settings.goalDate)).sort((a, b) => a.date.localeCompare(b.date))
);

// Al volver a usar los gastos fijos no se apuntan los meses en los que estuvieron quitados
export const resumeCharges = (fixedExpenses, today) => fixedExpenses.map((expense) => {
  const first = firstChargeMonth(expense.day, today);
  return expense.nextMonth < first ? { ...expense, nextMonth: first } : expense;
});

// Movimientos que toca apuntar hoy y cómo quedan los gastos fijos después
export function dueCharges(fixedExpenses, today, createdAt) {
  const transactions = fixedExpenses.flatMap(chargesUntil(today)).map((charge, index) => ({
    // Con un id propio de cada mes, apuntarlo dos veces no lo duplica
    id: `fixed-${charge.id}-${charge.month}`,
    type: 'expense',
    amount: charge.amount,
    conceptId: charge.conceptId,
    date: charge.date,
    note: charge.name,
    createdAt: createdAt + index,
    fixedId: charge.id,
    ...(charge.accountId && { accountId: charge.accountId }),
  }));
  const updated = fixedExpenses.map((expense) => {
    const charged = chargesUntil(today)(expense).at(-1);
    return charged ? { ...expense, nextMonth: nextMonth(charged.month) } : expense;
  });
  return { transactions, fixedExpenses: updated };
}
