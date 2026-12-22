// Genera los precache.js: los archivos que cada versión guarda para funcionar sin conexión.
// La versión sale del contenido, así que cambia sola cuando cambia algún archivo.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { posix } from 'node:path';
import { pathToFileURL } from 'node:url';
import { EDITIONS } from './editions.js';

const ROOT = new URL('../', import.meta.url);
const SHARED_FOLDERS = ['assets', 'js'];
const SHARED_FILES = ['css/styles.css'];
const PAGE_FILES = ['index.html', 'manifest.webmanifest'];

function listFolder(folder) {
  return readdirSync(new URL(`${folder}/`, ROOT), { withFileTypes: true }).flatMap((entry) => {
    const path = `${folder}/${entry.name}`;
    return entry.isDirectory() ? listFolder(path) : [path];
  });
}

export function buildPrecache({ folder, cachePrefix, excludedFiles }) {
  const shared = [...SHARED_FILES, ...SHARED_FOLDERS.flatMap(listFolder)]
    .filter((file) => !file.endsWith('.txt') && !excludedFiles.some((path) => file.startsWith(path)));
  const files = [...PAGE_FILES.map((file) => folder + file), ...shared].sort();
  const hash = createHash('sha256');
  files.forEach((file) => hash.update(file).update(readFileSync(new URL(file, ROOT))));

  const precache = {
    cachePrefix,
    version: hash.digest('hex').slice(0, 12),
    files: ['./', ...files.map((file) => posix.relative(folder, file))],
  };
  return `// Generado con «npm run build». No se edita a mano.\nself.PRECACHE = ${JSON.stringify(precache, null, 2)};\n`;
}

const outputOf = ({ folder }) => new URL(`${folder}precache.js`, ROOT);

export const readPrecache = (edition) => readFileSync(outputOf(edition), 'utf8');

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  EDITIONS.forEach((edition) => writeFileSync(outputOf(edition), buildPrecache(edition)));
}
