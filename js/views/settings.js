// Ajustes: saldo, meta, paga, sueldo y combustible. También es la primera pantalla al estrenar la app.
import { getState, saveSettings } from '../data/store.js';
import { HAS_CLAUDE, HAS_VEHICLE } from '../edition.js';
import { currentBalance, defaultFirstPayMonth } from '../logic/budget.js';
import { LAST_DATE, toISODate } from '../logic/dates.js';
import { firstSalaryMonth } from '../logic/incomes.js';
import { parseAmount, toInputValue } from '../logic/money.js';
import { netTotal } from '../logic/summary.js';
import { runSaving, showNotice } from './notice.js';

const form = document.querySelector('#settings-form');
const fields = form.elements;
const error = form.querySelector('[role="alert"]');

export function renderSettings() {
  const state = getState();
  const { settings } = state;
  document.querySelector('#settings-intro').hidden = settings !== null;
  if (!settings) return;

  fields.balance.value = toInputValue(currentBalance(state));
  fields.goalAmount.value = toInputValue(settings.goalAmount);
  fields.goalDate.value = settings.goalDate;
  fields.monthlyPay.value = toInputValue(settings.monthlyPay);
  fields.payDay.value = settings.payDay;
  // Sin sueldo, los campos se quedan vacíos
  fields.monthlySalary.value = settings.monthlySalary > 0 ? toInputValue(settings.monthlySalary) : '';
  fields.salaryDay.value = settings.monthlySalary > 0 ? settings.salaryDay : '';
  if (HAS_VEHICLE) {
    fields.refuelCost.value = toInputValue(settings.refuelCost);
    fields.refuelEveryDays.value = settings.refuelEveryDays;
    fields.lastRefuelDate.value = settings.lastRefuelDate;
  }
  if (HAS_CLAUDE) fields.claudeMonthlyCost.value = toInputValue(settings.claudeMonthlyCost);
}

const NO_REFUELS = { refuelCost: 0, refuelEveryDays: 45, lastRefuelDate: '' };

const readRefuels = () => ({
  refuelCost: parseAmount(fields.refuelCost.value),
  refuelEveryDays: Number(fields.refuelEveryDays.value),
  lastRefuelDate: fields.lastRefuelDate.value,
});

// La paga y el sueldo se pueden dejar en blanco
const parseOptionalAmount = (text) => (text.trim() === '' ? 0 : parseAmount(text));

function readForm() {
  const monthlySalary = parseOptionalAmount(fields.monthlySalary.value);
  return {
    balance: parseAmount(fields.balance.value),
    goalAmount: parseAmount(fields.goalAmount.value),
    goalDate: fields.goalDate.value,
    monthlyPay: parseOptionalAmount(fields.monthlyPay.value),
    payDay: Number(fields.payDay.value),
    monthlySalary,
    salaryDay: monthlySalary === 0 ? 1 : Number(fields.salaryDay.value),
    ...(HAS_VEHICLE ? readRefuels() : NO_REFUELS),
    claudeMonthlyCost: HAS_CLAUDE ? parseAmount(fields.claudeMonthlyCost.value) : 0,
  };
}

const isWholeBetween = (number, min, max) => Number.isInteger(number) && number >= min && number <= max;

function findError(values, today) {
  const {
    balance, goalAmount, goalDate, monthlyPay, payDay, monthlySalary, salaryDay,
    refuelCost, refuelEveryDays, lastRefuelDate, claudeMonthlyCost,
  } = values;
  if (balance === null) return 'Escribe el saldo de tu cuenta, por ejemplo 1.200 o 350,75.';
  if ([goalAmount, monthlyPay, monthlySalary, refuelCost, claudeMonthlyCost].some((amount) => amount === null || amount < 0)) {
    return 'Revisa los importes: todos tienen que ser de 0 o más.';
  }
  if (goalDate > LAST_DATE) return 'La fecha de la meta es demasiado lejana.';
  if (!goalDate || goalDate <= today) return 'La fecha de la meta tiene que ser posterior a hoy.';
  if (!isWholeBetween(payDay, 1, 31)) return 'El día de la paga va del 1 al 31.';
  if (!isWholeBetween(salaryDay, 1, 31)) return 'Escribe el día en que cobras el sueldo, del 1 al 31.';
  if (!isWholeBetween(refuelEveryDays, 1, 365)) return 'Los días entre repostajes van de 1 a 365.';
  if (lastRefuelDate > today) return 'El último repostaje no puede ser una fecha futura.';
  return '';
}

function submit(event) {
  event.preventDefault();
  const { settings, transactions } = getState();
  const today = toISODate(new Date());
  const { balance, ...values } = readForm();
  error.textContent = findError({ balance, ...values }, today);
  if (error.textContent) return;

  const isFirstTime = settings === null;
  const hadSalary = settings?.monthlySalary > 0;
  runSaving(async () => {
    await saveSettings({
      ...settings,
      startDate: settings?.startDate ?? today,
      firstPayMonth: settings?.firstPayMonth ?? defaultFirstPayMonth(today),
      firstSalaryMonth: hadSalary ? settings.firstSalaryMonth : firstSalaryMonth(values.salaryDay, today),
      ...values,
      // Se corrige el saldo inicial para que, con los movimientos, dé el saldo escrito
      startBalance: balance - netTotal(transactions),
    });
    showNotice('Ajustes guardados.');
    if (isFirstTime) location.hash = '#home';
  });
}

export function startSettings() {
  form.addEventListener('submit', submit);
}
