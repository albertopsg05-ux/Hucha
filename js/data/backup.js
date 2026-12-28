// Copia de seguridad: los datos en un archivo JSON. No incluye la clave de API ni el crédito,
// que son de cada dispositivo.
import { DEFAULT_CONCEPTS, PAY_CONCEPT_ID, SALARY_CONCEPT_ID } from './default-concepts.js';
import { isIconStyleValid } from './icon-options.js';
import {
  ACCOUNT_KINDS, DEFAULT_MAIN_ACCOUNT, isTransfer, MAIN_ACCOUNT_ID, MAX_ACCOUNTS,
} from '../logic/accounts.js';
import { LIMIT_PERIODS } from '../logic/spending-limit.js';
import { OPTION_NAMES } from '../logic/options.js';
import { addDays, FIRST_DATE, LAST_DATE } from '../logic/dates.js';

// Primer nombre de la app. Se mantiene para que sirvan las copias antiguas.
const APP_ID = 'mis-cuentas';
// Las que llevan cuentas o tarjetas usan la 2: así una app sin actualizar las rechaza en vez de perderlas
const BACKUP_VERSION = 1;
const ACCOUNTS_VERSION = 2;

// Una copia puede venir de otra persona: se limita todo lo que podría bloquear la app
export const MAX_BACKUP_BYTES = 5 * 1024 * 1024;
const MAX_CENTS = 1_000_000_000;
const MAX_NOTE = 80;
const MAX_NAME = 30;

const isAmount = (value) => Number.isInteger(value) && value >= 0 && value <= MAX_CENTS;
const isText = (value, maxLength) => typeof value === 'string' && value.length <= maxLength;
const isDate = (value) => isText(value, 10) && /^\d{4}-\d{2}-\d{2}$/.test(value)
  && value >= FIRST_DATE && value <= LAST_DATE
  && !Number.isNaN(Date.parse(value)) && addDays(value, 0) === value;
const isMonth = (value) => isText(value, 7) && isDate(`${value}-01`);
// Los id acaban dentro del HTML, así que solo se admiten los caracteres que usa la app
const isId = (value) => isText(value, 64) && /^[\w-]+$/.test(value);
const isWholeBetween = (value, min, max) => Number.isInteger(value) && value >= min && value <= max;

// Con un id repetido, la base de datos guardaría un solo registro y el saldo cambiaría al reabrir la app
const hasUniqueIds = (items) => new Set(items.map(({ id }) => id)).size === items.length;

// Se queda solo con los campos conocidos
const pick = (source, names) => Object.fromEntries(
  names.filter((name) => Object.hasOwn(source, name)).map((name) => [name, source[name]]),
);
const SETTINGS_FIELDS = [
  'id', 'startBalance', 'startDate', 'goalAmount', 'goalDate', 'monthlyPay', 'payDay', 'firstPayMonth',
  'monthlySalary', 'salaryDay', 'firstSalaryMonth', 'refuelCost', 'refuelEveryDays', 'lastRefuelDate',
  'claudeMonthlyCost', 'monthBudgets', 'limitPeriod', 'fixedExpenses', 'pendingMoney', 'incomeStyles', 'options',
  'accounts', 'mainAccount',
];
const PROFILE_FIELDS = ['name', 'photo'];
const CONCEPT_FIELDS = ['id', 'name', 'type'];
const TRANSACTION_FIELDS = ['id', 'type', 'amount', 'conceptId', 'date', 'note', 'createdAt', 'fixedId', 'accountId'];
const TRANSFER_FIELDS = ['id', 'type', 'amount', 'fromId', 'toId', 'date', 'note', 'createdAt'];
const ACCOUNT_FIELDS = ['id', 'name', 'kind', 'startBalance', 'icon', 'color'];
const MAIN_ACCOUNT_FIELDS = ['name', 'icon', 'color'];
const FIXED_FIELDS = ['id', 'name', 'amount', 'conceptId', 'day', 'nextMonth', 'icon', 'color', 'accountId'];
const STYLE_FIELDS = ['icon', 'color'];
const STYLED_INCOMES = [PAY_CONCEPT_ID, SALARY_CONCEPT_ID];
const PENDING_FIELDS = ['id', 'name', 'amount'];
const MAX_LIST = 100;

// La foto se enseña como imagen: solo se admite un JPEG incluido en la propia copia
const MAX_PHOTO = 200_000;
const isPhoto = (value) => isText(value, MAX_PHOTO) && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(value);

const isProfileValid = ({ name, photo }) => isText(name, MAX_NAME) && (photo === null || isPhoto(photo));

export function createBackup({ settings, concepts, transactions, profile }) {
  return {
    app: APP_ID,
    version: settings.accounts?.length > 0 ? ACCOUNTS_VERSION : BACKUP_VERSION,
    settings,
    concepts: concepts.slice(DEFAULT_CONCEPTS.length),
    transactions,
    profile: { name: profile.name, photo: profile.photo },
  };
}

// Las copias anteriores a la 0.9.0 no tienen sueldo
function isSalaryValid({ monthlySalary = 0, salaryDay = 1, firstSalaryMonth = '' }) {
  return isAmount(monthlySalary) && isWholeBetween(salaryDay, 1, 31)
    && (monthlySalary === 0 || isMonth(firstSalaryMonth));
}

const isFixedExpenseValid = ({ id, name, amount, conceptId, day, nextMonth, icon, color, accountId }, concepts, startDate, accountIds) => (
  isId(id) && isText(name, MAX_NAME) && isAmount(amount) && isWholeBetween(day, 1, 31)
  && isMonth(nextMonth) && nextMonth >= startDate.slice(0, 7)
  && isIconStyleValid({ icon, color })
  && isAccountIdValid(accountId, accountIds)
  && concepts.some((concept) => concept.id === conceptId && concept.type === 'expense')
);

const isPendingValid = ({ id, name, amount }) => isId(id) && isText(name, MAX_NAME) && isAmount(amount);

// Las copias anteriores a la 0.16.0 no tienen iconos elegidos
const areIncomeStylesValid = ({ incomeStyles = {} }) => Object.entries(incomeStyles)
  .every(([conceptId, style]) => STYLED_INCOMES.includes(conceptId) && isIconStyleValid(style));

// Las copias anteriores a la 0.21.0 no dicen qué opciones se usan, y las anteriores a la 0.23.0 no tienen cuentas
const areOptionsValid = ({ options }) => options === undefined
  || (options !== null && OPTION_NAMES.every((name) => typeof options[name] === 'boolean'
    || (name === 'accounts' && options[name] === undefined)));

const isAccountStyleValid = ({ name, icon, color }) => isText(name, MAX_NAME) && isIconStyleValid({ icon, color });

const areAccountsValid = ({ accounts = [], mainAccount = DEFAULT_MAIN_ACCOUNT }) => (
  Array.isArray(accounts) && accounts.length <= MAX_ACCOUNTS && hasUniqueIds(accounts)
  && isAccountStyleValid(mainAccount)
  && accounts.every((account) => isId(account.id) && account.id !== MAIN_ACCOUNT_ID
    && ACCOUNT_KINDS.includes(account.kind) && isWholeBetween(account.startBalance, -MAX_CENTS, MAX_CENTS)
    && isAccountStyleValid(account))
);

// Sin cuenta, es de la principal
const isAccountIdValid = (accountId, accountIds) => accountId === undefined || accountIds.includes(accountId);

// Las copias anteriores a la 0.12.0 no tienen nada de esto
function areListsValid({ startDate, limitPeriod = 'month', fixedExpenses = [], pendingMoney = [] }, concepts, accountIds) {
  return LIMIT_PERIODS.includes(limitPeriod)
    && [fixedExpenses, pendingMoney].every((list) => Array.isArray(list) && list.length <= MAX_LIST)
    && [fixedExpenses, pendingMoney].every(hasUniqueIds)
    && fixedExpenses.every((expense) => isFixedExpenseValid(expense, concepts, startDate, accountIds))
    && pendingMoney.every(isPendingValid);
}

function pickSettings(settings) {
  const picked = pick(settings, SETTINGS_FIELDS);
  if (picked.fixedExpenses) picked.fixedExpenses = picked.fixedExpenses.map((expense) => pick(expense, FIXED_FIELDS));
  if (picked.pendingMoney) picked.pendingMoney = picked.pendingMoney.map((item) => pick(item, PENDING_FIELDS));
  if (picked.accounts) picked.accounts = picked.accounts.map((account) => pick(account, ACCOUNT_FIELDS));
  if (picked.mainAccount) picked.mainAccount = pick(picked.mainAccount, MAIN_ACCOUNT_FIELDS);
  if (picked.options) picked.options = pick(picked.options, OPTION_NAMES);
  if (picked.incomeStyles) {
    picked.incomeStyles = Object.fromEntries(
      Object.entries(picked.incomeStyles).map(([conceptId, style]) => [conceptId, pick(style, STYLE_FIELDS)]),
    );
  }
  return picked;
}

function areSettingsValid(settings) {
  return isWholeBetween(settings.startBalance, -MAX_CENTS, MAX_CENTS)
    && [settings.goalAmount, settings.monthlyPay, settings.refuelCost, settings.claudeMonthlyCost].every(isAmount)
    && isWholeBetween(settings.payDay, 1, 31) && isWholeBetween(settings.refuelEveryDays, 1, 365)
    && [settings.startDate, settings.goalDate].every(isDate)
    && isMonth(settings.firstPayMonth)
    && isSalaryValid(settings)
    && areIncomeStylesValid(settings)
    && areOptionsValid(settings)
    && areAccountsValid(settings)
    && (settings.lastRefuelDate === '' || isDate(settings.lastRefuelDate))
    && Object.entries(settings.monthBudgets).every(([month, amount]) => isMonth(month) && isAmount(amount));
}

const isConceptValid = ({ id, name, type }) => isId(id) && isText(name, MAX_NAME) && type === 'expense';

function isTransactionValid(transaction, concepts, accountIds) {
  const { id, type, amount, conceptId, date, note, createdAt, fixedId, accountId, fromId, toId } = transaction;
  const isCommonValid = isId(id) && isAmount(amount) && isDate(date) && isText(note, MAX_NOTE) && Number.isFinite(createdAt);
  if (isTransfer(transaction)) {
    return isCommonValid && fromId !== toId && [fromId, toId].every((item) => [MAIN_ACCOUNT_ID, ...accountIds].includes(item));
  }
  const concept = concepts.find((item) => item.id === conceptId);
  return isCommonValid && concept?.type === type
    && (fixedId === undefined || isId(fixedId)) && isAccountIdValid(accountId, accountIds);
}

const pickTransaction = (transaction) => pick(transaction, isTransfer(transaction) ? TRANSFER_FIELDS : TRANSACTION_FIELDS);

// Comprueba el archivo entero antes de tocar nada. Lanza un error si no es una copia válida.
export function parseBackup(text) {
  // Las copias anteriores a la 0.11.0 no tienen perfil
  const { app, version, settings, concepts, transactions, profile = null } = JSON.parse(text);
  if (app !== APP_ID || ![BACKUP_VERSION, ACCOUNTS_VERSION].includes(version)) throw new Error('No es una copia de esta app');

  const allConcepts = [...DEFAULT_CONCEPTS, ...concepts];
  const accountIds = (settings.accounts ?? []).map(({ id }) => id);
  const isValid = areSettingsValid(settings)
    && areListsValid(settings, allConcepts, accountIds)
    && (profile === null || isProfileValid(profile))
    && concepts.every(isConceptValid)
    && [allConcepts, transactions].every(hasUniqueIds)
    && transactions.every((transaction) => isTransactionValid(transaction, allConcepts, accountIds));
  if (!isValid) throw new Error('La copia tiene datos incorrectos');
  return {
    settings: pickSettings(settings),
    concepts: concepts.map((concept) => pick(concept, CONCEPT_FIELDS)),
    transactions: transactions.map(pickTransaction),
    profile: profile && pick(profile, PROFILE_FIELDS),
  };
}
