// Ingresos fijos de cada mes, la paga y el sueldo: cuáles faltan por cobrar y cuándo llegan.
import { PAY_CONCEPT_ID, SALARY_CONCEPT_ID } from '../data/default-concepts.js';
import { lastDayOf, monthOf, monthsBetween, nextMonth } from './dates.js';

// Los dos son opcionales: con importe 0 no cuentan
export const fixedIncomes = (settings) => [
  { conceptId: PAY_CONCEPT_ID, amount: settings.monthlyPay, day: settings.payDay, firstMonth: settings.firstPayMonth },
  { conceptId: SALARY_CONCEPT_ID, amount: settings.monthlySalary, day: settings.salaryDay, firstMonth: settings.firstSalaryMonth },
].filter(({ amount }) => amount > 0);

// En los meses que no tienen ese día se cobra el último
export function incomeDate(month, day) {
  const date = `${month}-${String(day).padStart(2, '0')}`;
  const lastDay = lastDayOf(month);
  return date < lastDay ? date : lastDay;
}

// Los que faltan por cobrar hasta la meta, por fecha. Un ingreso apuntado con el mismo concepto
// da por cobrado el de ese mes.
export function pendingIncomes({ settings, transactions }, today) {
  const currentMonth = monthOf(today);
  return fixedIncomes(settings).flatMap(({ conceptId, amount, day, firstMonth }) => {
    const receivedMonths = new Set(
      transactions.filter((transaction) => transaction.conceptId === conceptId).map(({ date }) => monthOf(date)),
    );
    const start = firstMonth > currentMonth ? firstMonth : currentMonth;
    return monthsBetween(start, monthOf(settings.goalDate))
      .filter((month) => !receivedMonths.has(month))
      .map((month) => ({ conceptId, amount, date: incomeDate(month, day) }))
      .filter(({ date }) => date <= settings.goalDate);
  }).sort((a, b) => a.date.localeCompare(b.date));
}

// Primer sueldo que se cuenta: si el de este mes ya ha llegado, está en el saldo
export function firstSalaryMonth(day, today) {
  const month = monthOf(today);
  return incomeDate(month, day) > today ? month : nextMonth(month);
}
