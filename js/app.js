// Punto de entrada: carga los datos, conecta las pantallas y las dibuja.
import { getState, loadState, onChange } from './data/store.js';
import { HAS_CLAUDE, IS_DEMO } from './edition.js';
import { startOffline } from './offline.js';
import { showCurrentView, startRouter } from './router.js';
import { isEmbedded } from './security.js';
import { renderAccount } from './views/account.js';
import { remindBackup, renderBackup, startBackup } from './views/backup.js';
import { renderBudget, startBudget } from './views/budget.js';
import { renderCustomConcepts, startConceptForm } from './views/concept-form.js';
import { renderConcepts, startConcepts } from './views/concepts.js';
import { recordFixedExpenses, renderFixedExpenses, startFixedForm } from './views/fixed-form.js';
import { renderHome, startHome } from './views/home.js';
import { renderMonths, startMonths } from './views/months.js';
import { startMonthBudgetForm } from './views/month-budget-form.js';
import { showNotice } from './views/notice.js';
import { renderPendingMoney, startPendingForm } from './views/pending-form.js';
import { renderProfile, startProfile } from './views/profile.js';
import { renderSettings, startSettings } from './views/settings.js';
import { startTransactionForm } from './views/transaction-form.js';

// El chat y su crédito solo se cargan en la versión completa
const claudeViews = HAS_CLAUDE
  ? await Promise.all([import('./views/claude.js'), import('./views/credit-form.js')])
  : [];

function render() {
  renderSettings();
  renderBackup();
  if (!getState().settings) return;
  renderHome();
  renderProfile();
  renderAccount();
  renderMonths();
  renderBudget();
  renderConcepts();
  renderCustomConcepts();
  renderFixedExpenses();
  renderPendingMoney();
  claudeViews.forEach((view) => view.render());
}

// Estas dos pantallas enseñan tantas filas como quepan, así que dependen del tamaño
function renderLists() {
  if (!getState().settings) return;
  renderMonths();
  renderConcepts();
}

async function start() {
  try {
    await loadState();
    if (IS_DEMO) await (await import('./demo/start.js')).startDemo();
    startBackup();
    startBudget();
    startConceptForm();
    startConcepts();
    startFixedForm();
    startHome();
    startMonthBudgetForm();
    startMonths();
    startPendingForm();
    startProfile();
    startSettings();
    startTransactionForm();
    claudeViews.forEach((view) => view.start());
    onChange(() => {
      showCurrentView();
      render();
      // Un gasto fijo nuevo o una copia restaurada pueden traer pagos ya vencidos
      recordFixedExpenses();
    });
    startRouter(renderLists);
    render();
    window.addEventListener('resize', renderLists);
    if (await recordFixedExpenses() === 0) remindBackup();
  } catch (error) {
    console.error(error);
    showNotice('No se han podido cargar tus datos. Cierra la app y vuelve a abrirla.');
  }
  startOffline();
}

if (isEmbedded()) showNotice('Por seguridad, Hucha no funciona dentro de otra web. Ábrela en su propia dirección.');
else start();

// Al volver a la app puede haber cambiado el día o el mes
document.addEventListener('visibilitychange', () => {
  const isEditingSettings = location.hash === '#settings';
  if (document.hidden || isEditingSettings) return;
  render();
  recordFixedExpenses();
});
