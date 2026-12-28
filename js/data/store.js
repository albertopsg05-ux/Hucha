// Estado de la app en memoria. Cada cambio se guarda primero en la base de datos
// y después se avisa a las pantallas para que se vuelvan a dibujar.
import { getAll, put, putAll, remove, replaceData } from './database.js';
import { DEFAULT_CONCEPTS } from './default-concepts.js';
import { DEFAULT_MAIN_ACCOUNT, mergeIntoMain } from '../logic/accounts.js';
import { dueCharges } from '../logic/fixed-expenses.js';
import { activeFixedExpenses, optionsOfOldBackup } from '../logic/options.js';
import { PREVIOUS_OPTIONS } from '../edition.js';

// La clave y el crédito se guardan aparte de los ajustes para que no acaben en una copia de seguridad
const SETTINGS_ID = 'main';
const API_KEY_ID = 'claude-api-key';
const CREDIT_ID = 'claude-credit';
const PROFILE_ID = 'profile';
const LAST_BACKUP_ID = 'last-backup';
const IMPORTED_PAYMENTS_ID = 'imported-payments';

const EMPTY_PROFILE = { name: '', photo: null };

// Valores para los ajustes guardados antes de que existieran estos campos
const SETTINGS_DEFAULTS = {
  claudeMonthlyCost: 150, monthBudgets: {}, monthlySalary: 0, salaryDay: 1, firstSalaryMonth: '',
  limitPeriod: 'month', fixedExpenses: [], incomeStyles: {}, pendingMoney: [],
  accounts: [], mainAccount: DEFAULT_MAIN_ACCOUNT,
};

const completeSettings = (settings) => ({
  ...SETTINGS_DEFAULTS,
  ...settings,
  options: { ...PREVIOUS_OPTIONS, ...settings.options },
  id: SETTINGS_ID,
});

// credit: { balance, spent, replies }, con los importes en millonésimas de dólar
// lastBackup: fecha de la última copia, o null
// importedPayments: id de los pagos con Apple Pay ya revisados, también los que no se apuntaron
const state = {
  transactions: [], concepts: DEFAULT_CONCEPTS, settings: null, profile: EMPTY_PROFILE, lastBackup: null, apiKey: null, credit: null,
  importedPayments: [],
};
const listeners = [];

export const getState = () => state;

export const findConcept = (id) => state.concepts.find((concept) => concept.id === id);

export const onChange = (listener) => listeners.push(listener);

const notify = () => listeners.forEach((listener) => listener());

const replaceById = (items, item) => [...items.filter(({ id }) => id !== item.id), item];

export async function loadState() {
  const [transactions, customConcepts, records] = await Promise.all([
    getAll('transactions'),
    getAll('concepts'),
    getAll('settings'),
  ]);
  state.transactions = transactions;
  state.concepts = [...DEFAULT_CONCEPTS, ...customConcepts];
  const settings = records.find(({ id }) => id === SETTINGS_ID);
  state.settings = settings ? completeSettings(settings) : null;
  state.apiKey = records.find(({ id }) => id === API_KEY_ID)?.value ?? null;
  state.credit = records.find(({ id }) => id === CREDIT_ID) ?? null;
  state.profile = records.find(({ id }) => id === PROFILE_ID) ?? EMPTY_PROFILE;
  state.lastBackup = records.find(({ id }) => id === LAST_BACKUP_ID)?.value ?? null;
  state.importedPayments = records.find(({ id }) => id === IMPORTED_PAYMENTS_ID)?.value ?? [];
}

export async function saveTransaction(transaction) {
  await put('transactions', transaction);
  state.transactions = replaceById(state.transactions, transaction);
  notify();
}

// Guarda a la vez los pagos y cuáles se han revisado, para no volver a ofrecerlos
export async function saveImportedPayments(transactions, reviewedIds) {
  const importedPayments = [...new Set([...state.importedPayments, ...reviewedIds])];
  await putAll({ transactions, settings: { id: IMPORTED_PAYMENTS_ID, value: importedPayments } });
  state.importedPayments = importedPayments;
  state.transactions = transactions.reduce(replaceById, state.transactions);
  notify();
}

export async function deleteTransaction(id) {
  await remove('transactions', id);
  state.transactions = state.transactions.filter((transaction) => transaction.id !== id);
  notify();
}

export async function saveConcept(concept) {
  await put('concepts', concept);
  state.concepts = replaceById(state.concepts, concept);
  notify();
}

export async function deleteConcept(id) {
  await remove('concepts', id);
  state.concepts = state.concepts.filter((concept) => concept.id !== id);
  notify();
}

export async function saveSettings(settings) {
  const saved = completeSettings(settings);
  await put('settings', saved);
  state.settings = saved;
  notify();
}

// Un importe null devuelve el mes al reparto automático
export function saveMonthBudget(month, amount) {
  const monthBudgets = { ...state.settings.monthBudgets };
  if (amount === null) delete monthBudgets[month];
  else monthBudgets[month] = amount;
  return saveSettings({ ...state.settings, monthBudgets });
}

// changes: otros ajustes que se guardan a la vez, como el coste de repostar al añadir el coche
export const saveOption = (name, isUsed, changes = {}) => saveSettings({
  ...state.settings, ...changes, options: { ...state.settings.options, [name]: isUsed },
});

export const saveLimitPeriod = (limitPeriod) => saveSettings({ ...state.settings, limitPeriod });

export const saveFixedExpenses = (fixedExpenses) => saveSettings({ ...state.settings, fixedExpenses });

// style: { icon, color } de la paga o del sueldo
export const saveIncomeStyle = (conceptId, style) => saveSettings({
  ...state.settings, incomeStyles: { ...state.settings.incomeStyles, [conceptId]: style },
});

export const savePendingMoney = (pendingMoney) => saveSettings({ ...state.settings, pendingMoney });

// changes: { accounts, startBalance } al añadir o cambiar una cuenta, o { mainAccount }
export const saveAccounts = (changes) => saveSettings({ ...state.settings, ...changes });

export async function deleteAccount(id) {
  const { settings, changed, deletedIds } = mergeIntoMain(state, id);
  await putAll({ transactions: changed, settings, deletedIds });
  state.settings = settings;
  state.transactions = changed.reduce(replaceById, state.transactions.filter((item) => !deletedIds.includes(item.id)));
  notify();
}

// Apunta los gastos fijos que hayan vencido y los devuelve
export async function recordDueCharges(today) {
  const { transactions, fixedExpenses } = dueCharges(activeFixedExpenses(state.settings), today, Date.now());
  if (transactions.length === 0) return [];
  const settings = { ...state.settings, fixedExpenses };
  await putAll({ transactions, settings });
  state.settings = settings;
  state.transactions = transactions.reduce(replaceById, state.transactions);
  notify();
  return transactions;
}

export async function saveLastBackup(date) {
  await put('settings', { id: LAST_BACKUP_ID, value: date });
  state.lastBackup = date;
  notify();
}

// photo: imagen como texto (data:image/jpeg...), o null
export async function saveProfile({ name, photo }) {
  const saved = { id: PROFILE_ID, name, photo };
  await put('settings', saved);
  state.profile = saved;
  notify();
}

export async function saveApiKey(value) {
  await put('settings', { id: API_KEY_ID, value });
  state.apiKey = value;
  notify();
}

export async function deleteApiKey() {
  await remove('settings', API_KEY_ID);
  state.apiKey = null;
  notify();
}

async function saveCredit(credit) {
  const saved = { ...credit, id: CREDIT_ID };
  await put('settings', saved);
  state.credit = saved;
  notify();
}

// El saldo se copia de la web de Anthropic, porque la API no permite consultarlo
export const setCreditBalance = (balance) => saveCredit({ balance, spent: 0, replies: 0 });

export async function addCreditUse(cost) {
  if (!state.credit) return;
  const { balance, spent, replies } = state.credit;
  await saveCredit({ balance, spent: spent + cost, replies: replies + 1 });
}

// Deja la app como la primera vez que se abre. Conserva la clave y el crédito.
export async function clearData() {
  await replaceData({ settings: [], concepts: [], transactions: [] });
  await remove('settings', SETTINGS_ID);
  await remove('settings', IMPORTED_PAYMENTS_ID);
  Object.assign(state, { settings: null, concepts: DEFAULT_CONCEPTS, transactions: [], importedPayments: [] });
  notify();
}

// Las copias antiguas no tienen perfil: se queda el que hubiera
export async function restoreData({ settings, concepts, transactions, profile }) {
  const options = settings.options ?? optionsOfOldBackup(settings, state.settings?.options);
  const savedSettings = completeSettings({ ...settings, options });
  const savedProfile = profile ? { ...profile, id: PROFILE_ID } : state.profile;
  // Una copia antigua no tiene los últimos pagos: se olvida que se revisaron para poder importarlos otra vez
  const noImportedPayments = { id: IMPORTED_PAYMENTS_ID, value: [] };
  const records = [savedSettings, noImportedPayments, ...(profile ? [savedProfile] : [])];
  await replaceData({ settings: records, concepts, transactions });
  Object.assign(state, {
    settings: savedSettings, concepts: [...DEFAULT_CONCEPTS, ...concepts], transactions, profile: savedProfile,
    importedPayments: [],
  });
  notify();
}
