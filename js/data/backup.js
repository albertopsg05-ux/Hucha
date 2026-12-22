// Copia de seguridad: los datos en un archivo JSON. No incluye la clave de API ni el crédito,
// que son de cada dispositivo.
import { DEFAULT_CONCEPTS } from './default-concepts.js';

// Primer nombre de la app. Se mantiene para que sirvan las copias antiguas.
const APP_ID = 'mis-cuentas';
const BACKUP_VERSION = 1;

const isAmount = (value) => Number.isInteger(value) && value >= 0;
const isDate = (value) => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));
const isMonth = (value) => /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
const isText = (value) => typeof value === 'string';
// Los id acaban dentro del HTML, así que solo se admiten los caracteres que usa la app
const isId = (value) => /^[\w-]{1,64}$/.test(value);
const isPositiveInteger = (value) => Number.isInteger(value) && value > 0;

export function createBackup({ settings, concepts, transactions }) {
  return {
    app: APP_ID,
    version: BACKUP_VERSION,
    settings,
    concepts: concepts.slice(DEFAULT_CONCEPTS.length),
    transactions,
  };
}

// Las copias anteriores a la 0.9.0 no tienen sueldo
function isSalaryValid({ monthlySalary = 0, salaryDay = 1, firstSalaryMonth = '' }) {
  return isAmount(monthlySalary) && isPositiveInteger(salaryDay)
    && (monthlySalary === 0 || isMonth(firstSalaryMonth));
}

function areSettingsValid(settings) {
  return Number.isInteger(settings.startBalance)
    && [settings.goalAmount, settings.monthlyPay, settings.refuelCost, settings.claudeMonthlyCost].every(isAmount)
    && [settings.payDay, settings.refuelEveryDays].every(isPositiveInteger)
    && [settings.startDate, settings.goalDate].every(isDate)
    && isMonth(settings.firstPayMonth)
    && isSalaryValid(settings)
    && (settings.lastRefuelDate === '' || isDate(settings.lastRefuelDate))
    && Object.entries(settings.monthBudgets).every(([month, amount]) => isMonth(month) && isAmount(amount));
}

const isConceptValid = ({ id, name, type }) => isId(id) && isText(name) && type === 'expense';

function isTransactionValid({ id, type, amount, conceptId, date, note, createdAt }, concepts) {
  const concept = concepts.find((item) => item.id === conceptId);
  return isId(id) && isAmount(amount) && isDate(date) && isText(note)
    && Number.isFinite(createdAt) && concept?.type === type;
}

// Comprueba el archivo entero antes de tocar nada. Lanza un error si no es una copia válida.
export function parseBackup(text) {
  const { app, version, settings, concepts, transactions } = JSON.parse(text);
  if (app !== APP_ID || version !== BACKUP_VERSION) throw new Error('No es una copia de esta app');

  const allConcepts = [...DEFAULT_CONCEPTS, ...concepts];
  const isValid = areSettingsValid(settings)
    && concepts.every(isConceptValid)
    && transactions.every((transaction) => isTransactionValid(transaction, allConcepts));
  if (!isValid) throw new Error('La copia tiene datos incorrectos');
  return { settings, concepts, transactions };
}
