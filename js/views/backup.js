// Botones de Ajustes para guardar y restaurar la copia de seguridad.
import { createBackup, MAX_BACKUP_BYTES, parseBackup } from '../data/backup.js';
import { getState, restoreData } from '../data/store.js';
import { toISODate } from '../logic/dates.js';
import { runSaving, showNotice } from './notice.js';

const exportButton = document.querySelector('#export-backup');
const importInput = document.querySelector('#import-backup');

function download(file) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = file.name;
  link.click();
  // Se deja un margen para que el navegador empiece la descarga
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
}

async function exportBackup() {
  const content = JSON.stringify(createBackup(getState()), null, 2);
  const name = `hucha-${toISODate(new Date())}.backup.json`;
  const file = new File([content], name, { type: 'application/json' });

  // En el móvil se abre el menú de compartir, donde está «Guardar en Archivos»
  const isTouch = window.matchMedia('(pointer: coarse)').matches;
  if (!isTouch || !navigator.canShare?.({ files: [file] })) {
    download(file);
    return;
  }
  try {
    await navigator.share({ files: [file] });
  } catch (error) {
    // AbortError es que se ha cerrado el menú sin elegir nada
    if (error.name !== 'AbortError') download(file);
  }
}

async function importBackup() {
  const [file] = importInput.files;
  if (!file) return;

  let backup;
  try {
    if (file.size > MAX_BACKUP_BYTES) throw new Error('Archivo demasiado grande');
    backup = parseBackup(await file.text());
  } catch (error) {
    console.error(error);
    showNotice('Ese archivo no es una copia válida de esta app. No se ha cambiado nada.');
    return;
  } finally {
    // Permite volver a elegir el mismo archivo
    importInput.value = '';
  }

  const count = backup.transactions.length;
  const question = `La copia tiene ${count} ${count === 1 ? 'movimiento' : 'movimientos'}. Sustituirá todos los datos de este dispositivo. ¿Continuar?`;
  if (getState().settings && !window.confirm(question)) return;
  runSaving(async () => {
    await restoreData(backup);
    showNotice('Copia restaurada.');
    location.hash = '#home';
  });
}

export function renderBackup() {
  exportButton.hidden = getState().settings === null;
}

export function startBackup() {
  exportButton.addEventListener('click', exportBackup);
  importInput.addEventListener('change', importBackup);
}
