import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseAmount, toInputValue } from '../js/logic/money.js';

test('entiende los importes escritos a la española', () => {
  assert.equal(parseAmount('12,50'), 1250);
  assert.equal(parseAmount('12.5'), 1250);
  assert.equal(parseAmount('1.200'), 120000);
  assert.equal(parseAmount('1.200,05 €'), 120005);
  assert.equal(parseAmount('-3'), -300);
});

test('rechaza lo que no es un importe', () => {
  ['', 'abc', '1,234', '1,2,3', '--5'].forEach((text) => assert.equal(parseAmount(text), null));
});

test('vuelve a texto editable sin perder céntimos', () => {
  assert.equal(toInputValue(1250), '12,50');
  assert.equal(toInputValue(-705), '-7,05');
  assert.equal(toInputValue(120000), '1200');
});
