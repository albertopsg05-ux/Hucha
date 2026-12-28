// Acceso a IndexedDB: convierte su API de eventos en promesas.
import { DATABASE_NAME } from '../edition.js';

const DATABASE_VERSION = 1;
const STORES = ['transactions', 'concepts', 'settings'];

let connection;

function toPromise(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function openDatabase() {
  const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
  // Solo se ejecuta la primera vez o al subir de versión
  request.onupgradeneeded = () => {
    STORES.forEach((name) => request.result.createObjectStore(name, { keyPath: 'id' }));
  };
  return toPromise(request);
}

// iOS puede cortar la conexión mientras la app está en segundo plano
const isConnectionLost = (error) => ['InvalidStateError', 'UnknownError'].includes(error?.name);

// Hace la operación y espera a que quede guardada de verdad: o se guarda todo o nada
async function runTransaction(storeNames, mode, operation) {
  connection ??= openDatabase();
  const database = await connection;
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(storeNames, mode);
    let request;
    transaction.oncomplete = () => resolve(request?.result);
    transaction.onabort = () => reject(transaction.error);
    try {
      request = operation((name) => transaction.objectStore(name));
    } catch (error) {
      // Sin cancelarla, se guardaría lo que se hubiera hecho antes del error
      transaction.abort();
      reject(error);
    }
  });
}

// Si se ha cortado la conexión, abre otra y lo intenta una vez más. Repetirlo no duplica nada,
// porque cada registro se guarda con su id.
async function run(storeNames, mode, operation) {
  try {
    return await runTransaction(storeNames, mode, operation);
  } catch (error) {
    if (!isConnectionLost(error)) throw error;
    connection = undefined;
    return runTransaction(storeNames, mode, operation);
  }
}

// Sustituye los datos sin tocar la clave ni el crédito: si algo falla, se queda lo que había
export const replaceData = ({ transactions, concepts, settings }) => run(STORES, 'readwrite', (storeOf) => {
  [['transactions', transactions], ['concepts', concepts]].forEach(([name, items]) => {
    storeOf(name).clear();
    items.forEach((item) => storeOf(name).put(item));
  });
  settings.forEach((record) => storeOf('settings').put(record));
});

// deletedIds: movimientos que se borran a la vez
export const putAll = ({ transactions, settings, deletedIds = [] }) => run(['transactions', 'settings'], 'readwrite', (storeOf) => {
  transactions.forEach((item) => storeOf('transactions').put(item));
  deletedIds.forEach((id) => storeOf('transactions').delete(id));
  storeOf('settings').put(settings);
});

export const getAll = (storeName) => run(storeName, 'readonly', (storeOf) => storeOf(storeName).getAll());
export const put = (storeName, item) => run(storeName, 'readwrite', (storeOf) => storeOf(storeName).put(item));
export const remove = (storeName, id) => run(storeName, 'readwrite', (storeOf) => storeOf(storeName).delete(id));
