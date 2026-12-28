// Comprueba que la política de seguridad sigue en todas las páginas y que nada la esquiva.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { buildPages, readPage } from '../build/pages.js';
import { escapeHtml } from '../js/format.js';

const pages = { 'index.html': readPage('index.html'), ...buildPages() };
const htmlPages = Object.entries(pages).filter(([path]) => path.endsWith('.html'));
const policyOf = (html) => html.match(/Content-Security-Policy" content="([^"]+)"/)?.[1] ?? '';

test('todas las páginas bloquean el código ajeno', () => {
  assert.equal(htmlPages.length, 4);
  htmlPages.forEach(([path, html]) => {
    assert.match(policyOf(html), /default-src 'none'; script-src 'self';/, path);
    assert.doesNotMatch(policyOf(html), /unsafe|\*/, path);
  });
});

test('ninguna página usa código ni estilos dentro del HTML', () => {
  htmlPages.forEach(([path, html]) => assert.doesNotMatch(html, /<script(?![^>]*\ssrc=)|\sstyle="|\son\w+="/, path));
});

test('la demostración no puede conectarse con nadie, y las demás solo con Claude', () => {
  htmlPages.forEach(([path, html]) => {
    const allowed = path === 'demo/index.html' ? "connect-src 'self';" : "connect-src 'self' https://api.anthropic.com;";
    assert.ok(policyOf(html).includes(allowed), path);
  });
});

test('no hay ninguna clave de API en el código', () => {
  const files = readPage('precache.js').match(/js\/[\w/-]+\.js/g);
  files.forEach((file) => assert.doesNotMatch(readFileSync(new URL(`../${file}`, import.meta.url), 'utf8'), /sk-ant-\w{8}/, file));
});

test('el texto escrito nunca se interpreta como HTML', () => {
  assert.equal(escapeHtml('<img src=x onerror="a(\'b\')">'), '&lt;img src=x onerror=&quot;a(&#39;b&#39;)&quot;&gt;');
});
