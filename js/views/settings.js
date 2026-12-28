// Ajustes: saldo, meta, paga, sueldo y combustible. También es la primera pantalla al estrenar la app.
import { getState, saveSettings } from '../data/store.js';
import { formatDate, formatMoney } from '../format.js';
import { accountsWithBalance } from '../logic/accounts.js';
import { currentBalance, defaultFirstPayMonth } from '../logic/budget.js';
import { toISODate } from '../logic/dates.js';
import { firstSalaryMonth } from '../logic/incomes.js';
import {
  bestPossibleBalance, isAmountInRange, isBalanceInRange, lastGoalDate, MAX_AMOUNT, MAX_GOAL_YEARS,
} from '../logic/limits.js';
import { parseAmount, toInputValue } from '../logic/money.js';
import { netTotal } from '../logic/summary.js';
import { VERSION } from '../version.js';
import { getFirstOptions } from './first-steps.js';
import { runSaving, showNotice } from './notice.js';
import { fillRefuels, findRefuelError, NO_REFUELS, readRefuels } from './refuel-fields.js';

const form = document.querySelector('#settings-form');
const fields = form.elements;
const error = form.querySelector('[role="alert"]');

export function renderSettings() {
  const state = getState();
  const { settings } = state;
  document.querySelector('#settings-intro').hidden = settings !== null;
  if (settings) document.querySelector('#settings-title').textContent = 'Ajustes';
  document.querySelector('#app-version').textContent = `Versión ${VERSION}`;
  fields.goalDate.max = lastGoalDate(toISODate(new Date()));
  if (!settings) return;

  // Con varias cuentas, aquí se corrige solo la principal
  const [main, ...others] = accountsWithBalance(state);
  document.querySelector('#balance-label').textContent = `Saldo actual de ${others.length > 0 ? `«${main.name}»` : 'la cuenta'} (€)`;
  fields.balance.value = toInputValue(main.balance);
  fields.goalAmount.value = toInputValue(settings.goalAmount);
  fields.goalDate.value = settings.goalDate;
  fields.monthlyPay.value = toInputValue(settings.monthlyPay);
  fields.payDay.value = settings.payDay;
  // Sin sueldo, los campos se quedan vacíos
  fields.monthlySalary.value = settings.monthlySalary > 0 ? toInputValue(settings.monthlySalary) : '';
  fields.salaryDay.value = settings.monthlySalary > 0 ? settings.salaryDay : '';
  fillRefuels(fields, settings);
  fields.claudeMonthlyCost.value = toInputValue(settings.claudeMonthlyCost);
}

// La paga y el sueldo se pueden dejar en blanco
const parseOptionalAmount = (text) => (text.trim() === '' ? 0 : parseAmount(text));

// Lo de una opción que no se usa no se pregunta: se queda como estaba
function readForm(options) {
  const monthlySalary = parseOptionalAmount(fields.monthlySalary.value);
  return {
    balance: parseAmount(fields.balance.value),
    goalAmount: parseAmount(fields.goalAmount.value),
    goalDate: fields.goalDate.value,
    monthlyPay: parseOptionalAmount(fields.monthlyPay.value),
    payDay: Number(fields.payDay.value),
    monthlySalary,
    salaryDay: monthlySalary === 0 ? 1 : Number(fields.salaryDay.value),
    ...(options.vehicle && readRefuels(fields)),
    ...(options.claude && { claudeMonthlyCost: parseAmount(fields.claudeMonthlyCost.value) }),
  };
}

const isWholeBetween = (number, min, max) => Number.isInteger(number) && number >= min && number <= max;

function findError(values, options, today) {
  const { balance, goalAmount, goalDate, monthlyPay, payDay, monthlySalary, salaryDay, claudeMonthlyCost } = values;
  if (balance === null) return 'Escribe el saldo de tu cuenta, por ejemplo 1.200 o 350,75.';
  if (!isBalanceInRange(balance)) return `El saldo puede ser de ${formatMoney(MAX_AMOUNT)} como máximo.`;
  if (![goalAmount, monthlyPay, monthlySalary, ...(options.claude ? [claudeMonthlyCost] : [])].every(isAmountInRange)) {
    return `Revisa los importes: tienen que ir de 0 a ${formatMoney(MAX_AMOUNT)}.`;
  }
  if (goalDate > lastGoalDate(today)) return `La fecha de la meta puede ser de aquí a ${MAX_GOAL_YEARS} años como máximo.`;
  if (!goalDate || goalDate <= today) return 'La fecha de la meta tiene que ser posterior a hoy.';
  if (!isWholeBetween(payDay, 1, 31)) return 'El día de la paga va del 1 al 31.';
  if (!isWholeBetween(salaryDay, 1, 31)) return 'Escribe el día en que cobras el sueldo, del 1 al 31.';
  return options.vehicle ? findRefuelError(values, today) : '';
}

// Solo se mira al cambiar la meta: si después se gasta de más, los otros ajustes se pueden guardar
function findGoalError(state, previous, today) {
  const { goalAmount, goalDate } = state.settings;
  if (goalAmount === previous?.goalAmount && goalDate === previous?.goalDate) return '';
  const best = bestPossibleBalance(state, today);
  return best !== null && best < goalAmount
    ? `Aunque no gastaras nada, el ${formatDate(goalDate)} tendrías ${formatMoney(best)}. Baja la meta o alarga la fecha.`
    : '';
}

function submit(event) {
  event.preventDefault();
  const state = getState();
  const { settings, transactions } = state;
  const today = toISODate(new Date());
  const options = settings?.options ?? getFirstOptions();
  const { balance, ...values } = readForm(options);
  error.textContent = findError({ balance, ...values }, options, today);
  if (error.textContent) return;

  // Lo que cambia la cuenta principal lo cambia el total. Las demás se quedan como estaban.
  const totalBalance = settings ? currentBalance(state) + balance - accountsWithBalance(state)[0].balance : balance;
  if (!isBalanceInRange(totalBalance)) {
    error.textContent = `Entre todas tus cuentas pasarías de ${formatMoney(MAX_AMOUNT)}, que es el máximo.`;
    return;
  }

  const isFirstTime = settings === null;
  const hadSalary = settings?.monthlySalary > 0;
  const newSettings = {
    ...NO_REFUELS,
    claudeMonthlyCost: 0,
    ...settings,
    options,
    startDate: settings?.startDate ?? today,
    firstPayMonth: settings?.firstPayMonth ?? defaultFirstPayMonth(today),
    firstSalaryMonth: hadSalary ? settings.firstSalaryMonth : firstSalaryMonth(values.salaryDay, today),
    ...values,
    // Se corrige el saldo inicial para que, con los movimientos, dé el saldo escrito
    startBalance: totalBalance - netTotal(transactions),
  };
  error.textContent = findGoalError({ settings: newSettings, transactions }, settings, today);
  if (error.textContent) return;

  runSaving(async () => {
    await saveSettings(newSettings);
    showNotice('Ajustes guardados.');
    if (isFirstTime) location.hash = '#home';
  });
}

export function startSettings() {
  form.addEventListener('submit', submit);
}
