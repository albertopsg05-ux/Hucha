import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DEFAULT_CONCEPTS } from '../js/data/default-concepts.js';
import { availableConcepts } from '../js/logic/concepts.js';

const own = { id: 'propio', name: 'viajes', type: 'expense' };
const state = { concepts: [...DEFAULT_CONCEPTS, own], settings: {} };
const idsOf = (concepts) => concepts.map(({ id }) => id);

test('un concepto propio sustituye al de serie con el mismo nombre', () => {
  const ids = idsOf(availableConcepts(state));
  assert.ok(ids.includes('propio'));
  assert.ok(!ids.includes('travel'));
});

test('el concepto del movimiento que se edita no desaparece', () => {
  assert.ok(idsOf(availableConcepts(state, 'travel')).includes('travel'));
});

test('los conceptos de serie no se repiten', () => {
  assert.equal(new Set(idsOf(DEFAULT_CONCEPTS)).size, DEFAULT_CONCEPTS.length);
  assert.equal(new Set(DEFAULT_CONCEPTS.map(({ name }) => name)).size, DEFAULT_CONCEPTS.length);
});

test('los conceptos de una opción que no se usa no se ofrecen, salvo al editar uno', () => {
  const settings = { options: { vehicle: false, claude: false } };
  const ids = idsOf(availableConcepts({ ...state, settings }));
  assert.ok(!ids.includes('fuel') && !ids.includes('claude'));
  assert.ok(idsOf(availableConcepts({ ...state, settings }, 'fuel')).includes('fuel'));
});
