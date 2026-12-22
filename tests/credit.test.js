import assert from 'node:assert/strict';
import { test } from 'node:test';
import { replyCost } from '../js/claude/pricing.js';
import { estimatedReplies, isCreditLow, remainingCredit } from '../js/logic/credit.js';

test('calcula el coste según los tokens', () => {
  // 1.000 de entrada a 2 $ y 100 de salida a 10 $ por millón son 0,003 $
  assert.equal(replyCost({ input_tokens: 1000, output_tokens: 100 }), 3000);
  assert.equal(replyCost({
    input_tokens: 0, output_tokens: 0, cache_creation_input_tokens: 1000, cache_read_input_tokens: 1000, iterations: null,
  }), 2600);
});

test('suma todos los intentos de una respuesta', () => {
  const part = { input_tokens: 1000, output_tokens: 100 };
  assert.equal(replyCost({ ...part, iterations: [part, part] }), 6000);
});

test('estima lo que queda', () => {
  const credit = { balance: 5000000, spent: 200000, replies: 10 };
  assert.equal(remainingCredit(credit), 4800000);
  assert.equal(estimatedReplies(credit), 240);
  assert.equal(estimatedReplies({ ...credit, replies: 2 }), null);
  assert.equal(isCreditLow(credit), false);
  assert.equal(isCreditLow({ ...credit, spent: 4600000 }), true);
  assert.equal(remainingCredit({ ...credit, spent: 9000000 }), 0);
});
