// Sumas y agrupaciones de movimientos.
import { monthOf } from './dates.js';

export const totalAmount = (items) => items.reduce((total, { amount }) => total + amount, 0);

export const totalExpenses = (transactions) => totalAmount(transactions.filter(({ type }) => type === 'expense'));

export const totalIncome = (transactions) => totalAmount(transactions.filter(({ type }) => type === 'income'));

export const netTotal = (transactions) => totalIncome(transactions) - totalExpenses(transactions);

// Los más recientes primero; en el mismo día, el último apuntado
export function sortByNewest(transactions) {
  return [...transactions].sort(
    (a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt,
  );
}

// [{ month, transactions }] del mes más reciente al más antiguo
export function groupByMonth(transactions) {
  const groups = Map.groupBy(sortByNewest(transactions), ({ date }) => monthOf(date));
  return [...groups].map(([month, items]) => ({ month, transactions: items }));
}

// [{ conceptId, total, transactions }] solo con gastos, de mayor a menor
export function groupExpensesByConcept(transactions) {
  const expenses = sortByNewest(transactions).filter(({ type }) => type === 'expense');
  const groups = Map.groupBy(expenses, ({ conceptId }) => conceptId);
  return [...groups]
    .map(([conceptId, items]) => ({ conceptId, total: totalAmount(items), transactions: items }))
    .sort((a, b) => b.total - a.total);
}

// Gasto de cada día: Map de fecha a céntimos
export function expensesByDay(transactions) {
  const totals = new Map();
  transactions.filter(({ type }) => type === 'expense').forEach(({ date, amount }) => {
    totals.set(date, (totals.get(date) ?? 0) + amount);
  });
  return totals;
}
