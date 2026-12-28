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

// Ejecuta una operación y espera a que quede guardada de verdad
async function run(storeName, mode, operation) {
  connection ??= openDatabase();
  const database = await connection;
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(storeName, mode);
    const request = operation(transaction.objectStore(storeName));
    transaction.oncomplete = () => resolve(request.result);
    transaction.onabort = () => reject(transaction.error);
  });
}

// Escribe en varios almacenes a la vez: o se guarda todo o nada
async function runTogether(storeNames, operation) {
  connection ??= openDatabase();
  const database = await connection;
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(storeNames, 'readwrite');
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => reject(transaction.error);
    try {
      operation((name) => transaction.objectStore(name));
    } catch (error) {
      // Sin cancelarla, se guardaría lo que se hubiera hecho antes del error
      transaction.abort();
      reject(error);
    }
  });
}

// Sustituye los datos sin tocar la clave ni el crédito: si algo falla, se queda lo que había
export const replaceData = ({ transactions, concepts, settings }) => runTogether(STORES, (storeOf) => {
  [['transactions', transactions], ['concepts', concepts]].forEach(([name, items]) => {
    storeOf(name).clear();
    items.forEach((item) => storeOf(name).put(item));
  });
  settings.forEach((record) => storeOf('settings').put(record));
});

export const putAll = ({ transactions, settings }) => runTogether(['transactions', 'settings'], (storeOf) => {
  transactions.forEach((item) => storeOf('transactions').put(item));
  storeOf('settings').put(settings);
});

export const getAll = (storeName) => run(storeName, 'readonly', (store) => store.getAll());
export const put = (storeName, item) => run(storeName, 'readwrite', (store) => store.put(item));
export const remove = (storeName, id) => run(storeName, 'readwrite', (store) => store.delete(id));
