// Límites para que los datos sean realistas. Se comprueban al escribirlos, no al restaurar una
// copia: así no se pierde una copia antigua que los supere.
import { currentBalance } from './budget.js';
import { addDays, addMonths, dateInMonth, monthOf } from './dates.js';
import { fixedIncomes, pendingIncomes } from './incomes.js';
import { netTotal, totalAmount } from './summary.js';

export const MAX_AMOUNT = 1_000_000; // 10.000 €, también para el saldo
export const MAX_GOAL_YEARS = 5;
const MAX_REFUEL_AGE_DAYS = 365;

export const isAmountInRange = (amount) => amount !== null && amount >= 0 && amount <= MAX_AMOUNT;
export const isPositiveAmount = (amount) => isAmountInRange(amount) && amount > 0;
export const isBalanceInRange = (balance) => balance !== null && Math.abs(balance) <= MAX_AMOUNT;

export const lastGoalDate = (today) => (
  dateInMonth(addMonths(monthOf(today), MAX_GOAL_YEARS * 12), Number(today.slice(8)))
);

export const oldestRefuelDate = (today) => addDays(today, -MAX_REFUEL_AGE_DAYS);

// ¿Ese ingreso dejaría el saldo por encima del máximo? previous es el movimiento que sustituye.
export function exceedsMaxBalance(state, transaction, previous = null) {
  const change = netTotal([transaction]) - (previous ? netTotal([previous]) : 0);
  return change > 0 && currentBalance(state) + change > MAX_AMOUNT;
}

// Lo máximo que habría en la fecha de la meta sin gastar nada. Sin paga ni sueldo no se puede
// saber, porque el dinero llegará de otra forma: devuelve null.
export function bestPossibleBalance(state, today) {
  if (fixedIncomes(state.settings).length === 0) return null;
  return currentBalance(state) + totalAmount(pendingIncomes(state, today));
}
