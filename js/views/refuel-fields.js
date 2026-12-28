// Campos de los repostajes. Están en Ajustes y en la ventana para añadir el coche.
import { isAmountInRange, MAX_AMOUNT, oldestRefuelDate } from '../logic/limits.js';
import { parseAmount, toInputValue } from '../logic/money.js';
import { formatMoney } from '../format.js';

export const NO_REFUELS = { refuelCost: 0, refuelEveryDays: 45, lastRefuelDate: '' };

export function fillRefuels(fields, { refuelCost, refuelEveryDays, lastRefuelDate }) {
  fields.refuelCost.value = toInputValue(refuelCost);
  fields.refuelEveryDays.value = refuelEveryDays;
  fields.lastRefuelDate.value = lastRefuelDate;
}

export const readRefuels = (fields) => ({
  refuelCost: parseAmount(fields.refuelCost.value),
  refuelEveryDays: Number(fields.refuelEveryDays.value),
  lastRefuelDate: fields.lastRefuelDate.value,
});

export function findRefuelError({ refuelCost, refuelEveryDays, lastRefuelDate }, today) {
  if (!isAmountInRange(refuelCost)) return `Escribe lo que te cuesta repostar, de 0 a ${formatMoney(MAX_AMOUNT)}.`;
  if (!Number.isInteger(refuelEveryDays) || refuelEveryDays < 1 || refuelEveryDays > 365) {
    return 'Los días entre repostajes van de 1 a 365.';
  }
  if (lastRefuelDate > today) return 'El último repostaje no puede ser una fecha futura.';
  if (lastRefuelDate && lastRefuelDate < oldestRefuelDate(today)) {
    return 'El último repostaje es de hace más de un año. Revísalo o déjalo vacío.';
  }
  return '';
}
