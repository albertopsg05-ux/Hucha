import assert from 'node:assert/strict';
import { test } from 'node:test';
import { EDITIONS } from '../build/editions.js';
import { buildPages, readPage } from '../build/pages.js';
import { buildPrecache, readPrecache } from '../build/precache.js';
import { buildVersion } from '../build/version.js';

const HINT = 'Ejecuta «npm run build» antes de publicar';

test('las listas de archivos sin conexión están al día', () => {
  EDITIONS.forEach((edition) => assert.equal(readPrecache(edition), buildPrecache(edition), HINT));
});

test('el número de versión de Ajustes está al día', () => {
  assert.equal(readPage('js/version.js'), buildVersion(), HINT);
});

test('las páginas de las otras versiones están al día', () => {
  Object.entries(buildPages()).forEach(([path, content]) => assert.equal(readPage(path), content, HINT));
});

test('la demostración no llega a las demás versiones', () => {
  EDITIONS.forEach((edition) => assert.equal(readPrecache(edition).includes('js/demo/'), edition.name === 'demo', edition.name));
});

test('las direcciones antiguas llevan la misma app que la principal', () => {
  const filesOf = (edition) => readPrecache(edition).match(/js\/[\w/-]+\.js/g).sort();
  const [main, ...others] = EDITIONS.filter(({ name }) => name !== 'demo');
  others.forEach((edition) => assert.deepEqual(filesOf(edition), filesOf(main), edition.name));
});
