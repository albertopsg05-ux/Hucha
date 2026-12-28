import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DEFAULT_CONCEPTS } from '../js/data/default-concepts.js';
import { newPayments, parsePayments, suggestConcept } from '../js/logic/wallet-payments.js';

const read = (line) => parsePayments(line).payments[0];

test('entiende la fecha como la escriba el iPhone', () => {
  ['5 mar 2030, 9:07', '5 mar 2030 a las 9:07', '5 de marzo de 2030, 9:07', '05/03/2030 09:07', '5/3/30, 9:07', '2030-03-05T09:07:00+01:00', '5\u00a0mar\u00a02030, 9:07']
    .forEach((date) => assert.deepEqual(read(`${date} | 4,50\u00a0€ | Bar`), {
      id: 'wallet-2030-03-05-0907-450-1', date: '2030-03-05', amount: 450, merchant: 'Bar',
    }, date));
  ['31/02/2030', '5 foo 2030', '', 'ayer'].forEach((date) => assert.equal(read(`${date} | 1 € | Bar`), undefined, date));
});

test('entiende el importe en euros y no confunde otras monedas', () => {
  const amountOf = (text) => read(`05/03/2030 | ${text} | Bar`)?.amount;
  assert.deepEqual(['4,50 €', '€4.50', '4.5', '12 EUR', '1.234,56 €'].map(amountOf), [450, 450, 450, 1200, 123456]);
  assert.deepEqual(['4,50 US$', '£3', '0 €', '-2 €', '', '20.000 €'].map(amountOf), Array(6).fill(undefined));
});

test('cuenta las líneas que no entiende y respeta los «|» del comercio', () => {
  const { payments, unreadCount } = parsePayments('\uFEFF05/03/2030 | 1 € | A|B\r\n\r\nhola\n05/03/2030 |  | Bar\n05/03/2030 | 2 €');
  assert.deepEqual(payments.map(({ merchant }) => merchant), ['A|B', '']);
  assert.equal(unreadCount, 2);
});

test('dos pagos iguales son distintos, y al crecer el archivo conservan su id', () => {
  const line = '05/03/2030 10:00 | 1 € | Bar\n';
  const [first, second] = parsePayments(line + line).payments;
  assert.notEqual(first.id, second.id);
  assert.match(second.id, /^[\w-]{1,64}$/);
  assert.equal(parsePayments(line).payments[0].id, first.id);
});

test('no repite los ya importados, descartados, futuros ni anteriores al inicio', () => {
  const { payments } = parsePayments(['01/01/2030', '02/03/2030', '03/03/2030', '04/03/2030', '09/03/2030'].map((date) => `${date} | 1 € | Bar`).join('\n'));
  const state = { transactions: [{ id: payments[1].id }], importedPayments: [payments[2].id], settings: { startDate: '2030-02-01' } };
  assert.deepEqual(newPayments(payments, state, '2030-03-05').map(({ date }) => date), ['2030-03-04']);
});

test('propone el último concepto que se usó en ese comercio', () => {
  const transaction = (conceptId, createdAt) => ({ type: 'expense', note: 'Bar Pepe', conceptId, createdAt });
  const transactions = [transaction('outings', 2), transaction('food', 1)];
  assert.equal(suggestConcept('BAR PEPE', transactions, DEFAULT_CONCEPTS), 'outings');
  assert.equal(suggestConcept('Otro', transactions, DEFAULT_CONCEPTS), 'other');
  assert.equal(suggestConcept('', [{ ...transaction('food', 1), note: '' }], DEFAULT_CONCEPTS), 'other');
  assert.equal(suggestConcept('Bar Pepe', [transaction('borrado', 3)], DEFAULT_CONCEPTS), 'other');
});

test('reconoce las palabras escritas a mano en vez de las variables', () => {
  assert.deepEqual(parsePayments('Fecha actual | Importe | Comercio'), {
    payments: [], unreadCount: 0, hasTypedNames: true, hasMissingDates: false,
  });
  const { payments, unreadCount } = parsePayments('28/12/2026 | Importe | Comercio\n28/12/2026 | 3 € | Bar');
  assert.deepEqual([payments.length, unreadCount], [1, 0]);
});

test('admite el comercio antes que el importe', () => {
  const detailsOf = (text) => { const { amount, merchant } = read(`15 sept 2026, 9:41 | ${text}`); return [amount, merchant]; };
  assert.deepEqual(detailsOf('Bar Pepe | 4,50 €'), [450, 'Bar Pepe']);
  assert.deepEqual(detailsOf('1880 | 4,50 €'), [450, '1880']);
  assert.deepEqual(detailsOf('4,50 € | 1880'), [450, '1880']);
});

test('avisa si el atajo no escribe la fecha', () => {
  const { payments, unreadCount, hasMissingDates } = parsePayments(' | Bar | 4,50 €');
  assert.deepEqual([payments.length, unreadCount, hasMissingDates], [0, 1, true]);
});

test('pasa por alto las líneas sin pago, de ejecutar el atajo a mano', () => {
  const { payments, ...problems } = parsePayments('| |\n28/12/26, 14:21| |\n28/12/26, 14:30| 3,20 €| Bar');
  assert.deepEqual(payments, [{ id: 'wallet-2026-12-28-1430-320-1', date: '2026-12-28', amount: 320, merchant: 'Bar' }]);
  assert.deepEqual(problems, { unreadCount: 0, hasTypedNames: false, hasMissingDates: false });
});
