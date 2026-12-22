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

// Sustituye los datos de una vez, sin tocar la clave ni el crédito: si algo falla, se queda lo que había
export async function replaceData({ transactions, concepts, settings }) {
  connection ??= openDatabase();
  const database = await connection;
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORES, 'readwrite');
    [['transactions', transactions], ['concepts', concepts]].forEach(([name, items]) => {
      const store = transaction.objectStore(name);
      store.clear();
      items.forEach((item) => store.put(item));
    });
    settings.forEach((record) => transaction.objectStore('settings').put(record));
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => reject(transaction.error);
  });
}

// Guarda varios registros de una vez: o todos o ninguno
export async function putAll({ transactions, settings }) {
  connection ??= openDatabase();
  const database = await connection;
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(['transactions', 'settings'], 'readwrite');
    transactions.forEach((item) => transaction.objectStore('transactions').put(item));
    transaction.objectStore('settings').put(settings);
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => reject(transaction.error);
  });
}

export const getAll = (storeName) => run(storeName, 'readonly', (store) => store.getAll());
export const put = (storeName, item) => run(storeName, 'readwrite', (store) => store.put(item));
export const remove = (storeName, id) => run(storeName, 'readwrite', (store) => store.delete(id));
