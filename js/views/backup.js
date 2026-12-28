// Botones de Ajustes para guardar y restaurar la copia de seguridad.
import { createBackup, MAX_BACKUP_BYTES, parseBackup } from '../data/backup.js';
import { getState, restoreData, saveLastBackup } from '../data/store.js';
import { DAYS_BETWEEN_BACKUPS, isBackupDue } from '../logic/backup-reminder.js';
import { toISODate } from '../logic/dates.js';
import { runSaving, showNotice } from './notice.js';

const exportButton = document.querySelector('#export-backup');
const backupSection = document.querySelector('#backup-section');
// Al abrir la app por primera vez, restaurar va arriba, antes del formulario
const firstRestore = document.querySelector('#first-restore');
const reminder = document.querySelector('#backup-reminder');
const importInputs = document.querySelectorAll('#import-backup, #first-import-backup');

function download(file) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = file.name;
  link.click();
  // Se deja un margen para que el navegador empiece la descarga
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
}

// Devuelve si se ha llegado a guardar
async function exportBackup() {
  const content = JSON.stringify(createBackup(getState()), null, 2);
  const name = `hucha-${toISODate(new Date())}.backup.json`;
  const file = new File([content], name, { type: 'application/json' });

  // En el móvil se abre el menú de compartir, donde está «Guardar en Archivos»
  const isTouch = window.matchMedia('(pointer: coarse)').matches;
  if (!isTouch || !navigator.canShare?.({ files: [file] })) {
    download(file);
    return true;
  }
  try {
    await navigator.share({ files: [file] });
    return true;
  } catch (error) {
    // AbortError es que se ha cerrado el menú sin elegir nada
    if (error.name === 'AbortError') return false;
    download(file);
    return true;
  }
}

async function saveBackup() {
  if (await exportBackup()) runSaving(() => saveLastBackup(toISODate(new Date())));
}

async function importBackup({ target }) {
  const [file] = target.files;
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
    target.value = '';
  }

  const count = backup.transactions.length;
  const question = `La copia tiene ${count} ${count === 1 ? 'movimiento' : 'movimientos'}. Sustituirá todos los datos de este dispositivo. ¿Continuar?`;
  if (getState().settings && !window.confirm(question)) return;
  runSaving(async () => {
    await restoreData(backup);
    await saveLastBackup(toISODate(new Date()));
    showNotice('Copia restaurada.');
    location.hash = '#home';
  });
}

export function renderBackup() {
  const isFirstTime = getState().settings === null;
  firstRestore.hidden = !isFirstTime;
  backupSection.hidden = isFirstTime;
  reminder.hidden = !isBackupDue(getState(), toISODate(new Date()));
}

export function remindBackup() {
  if (reminder.hidden) return;
  showNotice(`Llevas ${DAYS_BETWEEN_BACKUPS} días o más sin guardar una copia. Toca «Guardar copia», abajo.`);
}

export function startBackup() {
  exportButton.addEventListener('click', saveBackup);
  reminder.addEventListener('click', saveBackup);
  importInputs.forEach((input) => input.addEventListener('change', importBackup));
}
