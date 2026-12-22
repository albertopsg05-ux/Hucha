// Genera las carpetas de las otras versiones a partir de los archivos de la raíz:
// quita de index.html los bloques marcados, por ejemplo entre «solo-claude» y «/solo-claude»,
// y ajusta las rutas a su carpeta.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { EDITIONS } from './editions.js';

const ROOT = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, ROOT), 'utf8');

function removeBlock(html, mark) {
  const block = new RegExp(`[ \\t]*<!-- ${mark} -->[\\s\\S]*?<!-- /${mark} -->\\n?`, 'g');
  return html.replace(block, '');
}

// Las otras versiones no usan la API, así que no se conectan con nadie
const removeClaudeAccess = (html) => html.replace(" https://api.anthropic.com;", ';');

function buildPage({ name, title = 'Hucha', removedBlocks }) {
  return removeClaudeAccess(removedBlocks.reduce(removeBlock, read('index.html')))
    .replace(/[ \t]*<!-- \/?solo-[a-z]+ -->\n?/g, '')
    .replace('<html lang="es">', `<!-- Generado con «npm run build». No se edita a mano. -->\n<html lang="es" data-edition="${name}">`)
    .replace('<title>Hucha</title>', `<title>${title}</title>`)
    .replace(/(href|src)="(assets|css|js)\//g, '$1="../$2/');
}

function buildManifest({ name, title = 'Hucha' }) {
  const manifest = JSON.parse(read('manifest.webmanifest'));
  // El navegador distingue las apps instaladas por su id
  manifest.id = `hucha-${name}`;
  manifest.name = title;
  manifest.short_name = title;
  manifest.icons = manifest.icons.map((icon) => ({ ...icon, src: `../${icon.src}` }));
  return `${JSON.stringify(manifest, null, 2)}\n`;
}

const SERVICE_WORKER = '// Generado con «npm run build». Usa el precache.js de esta carpeta.\nimportScripts(\'../sw.js\');\n';

// Devuelve { ruta: contenido } de todas las carpetas
export function buildPages() {
  return Object.fromEntries(EDITIONS.filter(({ folder }) => folder).flatMap((edition) => [
    [`${edition.folder}index.html`, buildPage(edition)],
    [`${edition.folder}manifest.webmanifest`, buildManifest(edition)],
    [`${edition.folder}sw.js`, SERVICE_WORKER],
  ]));
}

export const readPage = read;

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  Object.entries(buildPages()).forEach(([path, content]) => {
    const file = new URL(path, ROOT);
    mkdirSync(new URL('./', file), { recursive: true });
    writeFileSync(file, content);
  });
}
