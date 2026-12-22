// Módulo Cuenta: total que hay en la cuenta, meta de ahorro y últimos movimientos.
import { getState } from '../data/store.js';
import { formatMoney, formatMonth } from '../format.js';
import { currentBalance } from '../logic/budget.js';
import { monthOf, toISODate } from '../logic/dates.js';
import { sortByNewest, totalExpenses, totalIncome } from '../logic/summary.js';
import { coins, emptyMessage, transactionList } from './components.js';

const LATEST_COUNT = 5;

const view = document.querySelector('[data-view="account"]');

export function renderAccount() {
  const state = getState();
  const { settings, transactions } = state;
  const month = monthOf(toISODate(new Date()));
  const monthTransactions = transactions.filter(({ date }) => monthOf(date) === month);
  const missing = settings.goalAmount - currentBalance(state);

  view.querySelector('#balance').textContent = formatMoney(currentBalance(state));
  view.querySelector('#goal-status').textContent = missing > 0
    ? `Te faltan ${formatMoney(missing)} para tu meta de ${formatMoney(settings.goalAmount)}.`
    : `Ya tienes los ${formatMoney(settings.goalAmount)} de tu meta.`;
  view.querySelector('#goal-coins').innerHTML = coins(currentBalance(state), settings.goalAmount);
  view.querySelector('#month-name').textContent = formatMonth(month);
  view.querySelector('#month-income').textContent = formatMoney(totalIncome(monthTransactions));
  view.querySelector('#month-expenses').textContent = formatMoney(totalExpenses(monthTransactions));
  view.querySelector('#latest-transactions').innerHTML = transactions.length > 0
    ? transactionList(sortByNewest(transactions).slice(0, LATEST_COUNT))
    : emptyMessage('Todavía no has apuntado nada. Pulsa «Añadir» para empezar.');
}
