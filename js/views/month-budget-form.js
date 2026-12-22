// Formulario para fijar a mano el presupuesto de un mes.
import { getState, saveMonthBudget } from '../data/store.js';
import { formatMoney, formatMonth } from '../format.js';
import { isAmountInRange, MAX_AMOUNT } from '../logic/limits.js';
import { parseAmount, toInputValue } from '../logic/money.js';
import { runSaving, showNotice } from './notice.js';

const dialog = document.querySelector('#month-budget-dialog');
const form = dialog.querySelector('form');
const field = form.elements.amount;
const error = form.querySelector('[role="alert"]');

let editingMonth;

const showError = (text) => { error.textContent = text; };

export function openMonthBudgetForm(month) {
  editingMonth = month;
  const fixedAmount = getState().settings.monthBudgets[month];
  dialog.querySelector('h2').textContent = `Presupuesto de ${formatMonth(month).toLowerCase()}`;
  field.value = fixedAmount === undefined ? '' : toInputValue(fixedAmount);
  showError('');
  dialog.showModal();
}

function submit(event) {
  event.preventDefault();
  const isAutomatic = field.value.trim() === '';
  const amount = isAutomatic ? null : parseAmount(field.value);
  if (!isAutomatic && !isAmountInRange(amount)) {
    showError(`Escribe un importe de 0 a ${formatMoney(MAX_AMOUNT)}, o deja el campo vacío.`);
    return;
  }
  runSaving(async () => {
    await saveMonthBudget(editingMonth, amount);
    dialog.close();
    showNotice('Plan reajustado.');
  }, showError);
}

export function startMonthBudgetForm() {
  form.addEventListener('submit', submit);
  form.querySelector('#cancel-month-budget').addEventListener('click', () => dialog.close());
}
