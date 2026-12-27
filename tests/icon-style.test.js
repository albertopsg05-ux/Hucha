// Iconos y colores elegidos por la persona.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { COLOR_OPTIONS, DEFAULT_COLOR, defaultIcon, ICON_OPTIONS } from '../js/data/icon-options.js';
import { iconStyle } from '../js/logic/icon-style.js';
import { conceptIcon } from '../js/views/concept-icons.js';

const settings = {
  fixedExpenses: [{ id: 'new', icon: 'music', color: 'green' }, { id: 'old' }],
  incomeStyles: { pay: { icon: 'star', color: 'gold' } },
};

test('un movimiento usa el icono de su gasto fijo o de su ingreso', () => {
  assert.deepEqual(iconStyle(settings, { fixedId: 'new', conceptId: 'subscriptions' }), { icon: 'music', color: 'green' });
  assert.deepEqual(iconStyle(settings, { conceptId: 'pay' }), { icon: 'star', color: 'gold' });
});

test('sin icono elegido, o con el gasto fijo borrado, se ve el del concepto', () => {
  const plain = conceptIcon('subscriptions');
  ['old', 'deleted'].forEach((fixedId) => {
    assert.equal(conceptIcon('subscriptions', iconStyle(settings, { fixedId, conceptId: 'subscriptions' })), plain);
  });
  assert.equal(defaultIcon('concepto-propio'), 'tag');
});

test('cada icono tiene su dibujo y cada color, su estilo', () => {
  const drawings = ICON_OPTIONS.map(({ id }) => conceptIcon(id));
  assert.equal(new Set(drawings).size, ICON_OPTIONS.length);
  const css = readFileSync(new URL('../css/input.css', import.meta.url), 'utf8');
  COLOR_OPTIONS.filter(({ id }) => id !== DEFAULT_COLOR).forEach(({ id }) => assert.ok(css.includes(`.tile-${id} {`), id));
});
