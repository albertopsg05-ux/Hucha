// Punto de entrada: carga los datos, conecta las pantallas y las dibuja.
import { getState, loadState, onChange } from './data/store.js';
import { startOffline } from './offline.js';
import { showCurrentView, startRouter } from './router.js';
import { renderAccount } from './views/account.js';
import { renderBackup, startBackup } from './views/backup.js';
import { renderBudget, startBudget } from './views/budget.js';
import { renderClaude, startClaude } from './views/claude.js';
import { renderCustomConcepts, startConceptForm } from './views/concept-form.js';
import { renderConcepts, startConcepts } from './views/concepts.js';
import { renderCredit, startCreditForm } from './views/credit-form.js';
import { renderHome, startHome } from './views/home.js';
import { renderMonths, startMonths } from './views/months.js';
import { startMonthBudgetForm } from './views/month-budget-form.js';
import { showNotice } from './views/notice.js';
import { renderSettings, startSettings } from './views/settings.js';
import { startTransactionForm } from './views/transaction-form.js';

function render() {
  renderSettings();
  renderBackup();
  if (!getState().settings) return;
  renderHome();
  renderAccount();
  renderMonths();
  renderBudget();
  renderConcepts();
  renderCustomConcepts();
  renderClaude();
  renderCredit();
}

// Estas dos pantallas enseñan tantas filas como quepan, así que dependen del tamaño
function renderLists() {
  if (!getState().settings) return;
  renderMonths();
  renderConcepts();
}

try {
  await loadState();
  startBackup();
  startBudget();
  startClaude();
  startConceptForm();
  startConcepts();
  startCreditForm();
  startHome();
  startMonthBudgetForm();
  startMonths();
  startSettings();
  startTransactionForm();
  onChange(() => {
    showCurrentView();
    render();
  });
  startRouter(renderLists);
  render();
  window.addEventListener('resize', renderLists);
} catch (error) {
  console.error(error);
  showNotice('No se han podido cargar tus datos. Cierra la app y vuelve a abrirla.');
}

startOffline();

// Al volver a la app puede haber cambiado el día o el mes
document.addEventListener('visibilitychange', () => {
  const isEditingSettings = location.hash === '#settings';
  if (!document.hidden && !isEditingSettings) render();
});
