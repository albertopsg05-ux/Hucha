// Genera js/version.js con el número de versión de package.json, para enseñarlo en Ajustes.
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const ROOT = new URL('../', import.meta.url);

export function buildVersion() {
  const { version } = JSON.parse(readFileSync(new URL('package.json', ROOT), 'utf8'));
  return `// Generado con «npm run build». No se edita a mano.\nexport const VERSION = '${version}';\n`;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  writeFileSync(new URL('js/version.js', ROOT), buildVersion());
}
