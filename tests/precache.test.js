import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildPrecache, readPrecache } from '../build/precache.js';

test('la lista de archivos sin conexión está al día', () => {
  assert.equal(readPrecache(), buildPrecache(), 'Ejecuta «npm run build» antes de publicar');
});
