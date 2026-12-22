// Versión de demostración: carga los datos inventados y añade el botón «Demo».
import {
  addCreditUse, clearData, getState, restoreData, saveApiKey, saveLastBackup, setCreditBalance,
} from '../data/store.js';
import { DAYS_BETWEEN_BACKUPS } from '../logic/backup-reminder.js';
import { MICROS_PER_DOLLAR } from '../claude/pricing.js';
import { addDays, toISODate } from '../logic/dates.js';
import { runSaving, showNotice } from '../views/notice.js';
import { startExamples } from './chat.js';
import { buildDemoData } from './data.js';

async function loadDemoData() {
  const today = toISODate(new Date());
  await restoreData(buildDemoData(today));
  // No es una clave: solo hace que se vea el chat
  await saveApiKey('demo');
  await setCreditBalance(5 * MICROS_PER_DOLLAR);
  for (let reply = 0; reply < 20; reply += 1) await addCreditUse(0.014 * MICROS_PER_DOLLAR);
  // Con la última copia tan atrás se ve el aviso para guardar otra
  await saveLastBackup(addDays(today, -DAYS_BETWEEN_BACKUPS));
}

function buildDialog() {
  const dialog = document.createElement('dialog');
  dialog.className = 'sheet';
  dialog.setAttribute('aria-labelledby', 'demo-title');
  dialog.innerHTML = `
    <h2 id="demo-title" class="text-xl font-semibold">Versión de demostración</h2>
    <p class="mt-3">Los datos son inventados y no se mezclan con los de tu app. Cambia lo que quieras: siempre puedes volver a empezar.</p>
    <div class="mt-5 grid gap-3">
      <button type="button" class="button-primary" id="demo-reset">Volver a los datos de ejemplo</button>
      <button type="button" class="button" id="demo-empty">Ver la app sin datos, como la primera vez</button>
      <button type="button" class="button" id="demo-close">Cerrar</button>
    </div>
    <p class="mt-3 text-sm text-muted">Si la dejas sin datos, al recargar la página vuelven los de ejemplo.</p>`;
  document.body.append(dialog);

  dialog.querySelector('#demo-close').addEventListener('click', () => dialog.close());
  dialog.querySelector('#demo-reset').addEventListener('click', () => runSaving(async () => {
    await loadDemoData();
    dialog.close();
    location.hash = '#home';
    showNotice('Datos de ejemplo cargados.');
  }));
  dialog.querySelector('#demo-empty').addEventListener('click', () => runSaving(async () => {
    await clearData();
    document.querySelector('#settings-form').reset();
    dialog.close();
  }));
  return dialog;
}

function addDemoButton() {
  const dialog = buildDialog();
  const button = document.createElement('button');
  button.type = 'button';
  button.id = 'demo-options';
  button.className = 'text-button text-sm';
  button.textContent = 'Demo';
  button.addEventListener('click', () => dialog.showModal());
  document.querySelector('#add-transaction').before(button);
}

export async function startDemo() {
  addDemoButton();
  startExamples();
  if (!getState().settings) await loadDemoData();
}
