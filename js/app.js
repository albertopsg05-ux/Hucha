// Punto de entrada: carga los datos, conecta las pantallas y las dibuja.
import { getState, loadState, onChange } from './data/store.js';
import { IS_DEMO } from './edition.js';
import { usesOption } from './logic/options.js';
import { startOffline } from './offline.js';
import { showCurrentView, startRouter } from './router.js';
import { blockClaude, isEmbedded, unblockClaude } from './security.js';
import { startAccountForm } from './views/account-form.js';
import { renderAccount } from './views/account.js';
import { renderAccounts, startAccounts } from './views/accounts.js';
import { remindBackup, renderBackup, startBackup } from './views/backup.js';
import { renderBudget, startBudget } from './views/budget.js';
import { renderCustomConcepts, startConceptForm } from './views/concept-form.js';
import { renderConcepts, startConcepts } from './views/concepts.js';
import { renderFirstSteps, startFirstSteps } from './views/first-steps.js';
import { recordFixedExpenses, renderFixedExpenses, startFixedForm } from './views/fixed-form.js';
import { renderHome, startHome } from './views/home.js';
import { startIncomeStyleForm } from './views/income-style-form.js';
import { startImportPayments } from './views/import-payments.js';
import { renderMonths, startMonths } from './views/months.js';
import { startMonthBudgetForm } from './views/month-budget-form.js';
import { showNotice } from './views/notice.js';
import { renderOptions, startOptions } from './views/options.js';
import { renderPendingMoney, startPendingForm } from './views/pending-form.js';
import { renderProfile, startProfile } from './views/profile.js';
import { renderSettings, startSettings } from './views/settings.js';
import { startTransactionForm } from './views/transaction-form.js';
import { startTransferForm } from './views/transfer-form.js';

const usesClaude = () => getState().settings !== null && usesOption(getState().settings, 'claude');

let claudeViews;

async function loadClaudeViews() {
  const views = await Promise.all([import('./views/claude.js'), import('./views/credit-form.js')]);
  views.forEach((view) => view.start());
  return views;
}

// El chat y su crédito solo se cargan si se usan. Si no, se corta la conexión con Anthropic.
async function renderClaude() {
  if (!usesClaude()) {
    blockClaude();
    return;
  }
  claudeViews ??= loadClaudeViews();
  (await claudeViews).forEach((view) => view.render());
}

// Al añadir Claude, la conexión sigue cortada hasta recargar: se hace al entrar en el chat
const connectClaude = () => {
  if (location.hash === '#claude' && usesClaude()) unblockClaude();
};

function render() {
  renderSettings();
  renderFirstSteps();
  renderBackup();
  renderClaude();
  if (!getState().settings) return;
  renderHome();
  renderProfile();
  renderAccount();
  renderAccounts();
  renderMonths();
  renderBudget();
  renderConcepts();
  renderCustomConcepts();
  renderFixedExpenses();
  renderPendingMoney();
  renderOptions();
}

async function start() {
  try {
    await loadState();
    if (IS_DEMO) await (await import('./demo/start.js')).startDemo();
    startAccountForm();
    startAccounts();
    startBackup();
    startBudget();
    startConceptForm();
    startConcepts();
    startFirstSteps();
    startFixedForm();
    startHome();
    startImportPayments();
    startIncomeStyleForm();
    startMonthBudgetForm();
    startMonths();
    startOptions();
    startPendingForm();
    startProfile();
    startSettings();
    startTransactionForm();
    startTransferForm();
    onChange(() => {
      showCurrentView();
      render();
      // Un gasto fijo nuevo o una copia restaurada pueden traer pagos ya vencidos
      recordFixedExpenses();
    });
    startRouter();
    window.addEventListener('hashchange', connectClaude);
    render();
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
