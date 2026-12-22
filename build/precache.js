// Genera precache.js: los archivos que la app guarda para funcionar sin conexión.
// La versión sale del contenido, así que cambia sola cuando cambia algún archivo.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const ROOT = new URL('../', import.meta.url);
const OUTPUT = new URL('precache.js', ROOT);
const FOLDERS = ['assets', 'js'];
const FILES = ['index.html', 'manifest.webmanifest', 'css/styles.css'];

function listFolder(folder) {
  return readdirSync(new URL(`${folder}/`, ROOT), { withFileTypes: true }).flatMap((entry) => {
    const path = `${folder}/${entry.name}`;
    return entry.isDirectory() ? listFolder(path) : [path];
  });
}

export function buildPrecache() {
  const files = [...FILES, ...FOLDERS.flatMap(listFolder)].filter((file) => !file.endsWith('.txt')).sort();
  const hash = createHash('sha256');
  files.forEach((file) => hash.update(file).update(readFileSync(new URL(file, ROOT))));
  const precache = { version: hash.digest('hex').slice(0, 12), files: ['./', ...files] };
  return `// Generado con «npm run build». No se edita a mano.\nself.PRECACHE = ${JSON.stringify(precache, null, 2)};\n`;
}

export const readPrecache = () => readFileSync(OUTPUT, 'utf8');

if (import.meta.url === pathToFileURL(process.argv[1]).href) writeFileSync(OUTPUT, buildPrecache());
