// Pantalla «Qué quieres en Hucha»: añadir o quitar opciones cuando ya se usa la app.
import { getState, saveOption } from '../data/store.js';
import { formatMoney } from '../format.js';
import { calculateBudget } from '../logic/budget.js';
import { toISODate } from '../logic/dates.js';
import { resumeCharges } from '../logic/fixed-expenses.js';
import { isAmountInRange, MAX_AMOUNT } from '../logic/limits.js';
import { parseAmount, toInputValue } from '../logic/money.js';
import { runSaving, showNotice } from './notice.js';
import { optionListHtml, OPTIONS, showChosenOptions } from './option-list.js';
import { fillRefuels, findRefuelError, readRefuels } from './refuel-fields.js';
import { submitOnce } from './submit-once.js';

const DEFAULT_CLAUDE_COST = 150;

const list = document.querySelector('#option-list');
const dialog = document.querySelector('#option-dialog');
const form = dialog.querySelector('form');
const fields = form.elements;
const error = form.querySelector('[role="alert"]');

// Lo que se está añadiendo o quitando: { name, isAdding }
let change = null;

const today = () => toISODate(new Date());
const showError = (text) => { error.textContent = text; };
const titleOf = (name) => OPTIONS.find((option) => option.name === name).title;

// Al quitar algo que tenía dinero apartado, ese dinero vuelve al presupuesto
function releasedText(amount) {
  return amount > 0 ? `Los ${formatMoney(amount)} que tenía apartados vuelven a tu presupuesto.` : 'Tu presupuesto no cambia.';
}

// Qué se queda y qué cambia al quitar cada opción
const REMOVALS = {
  vehicle: (plan) => ({
    kept: 'Los repostajes que ya apuntaste, y tu saldo.',
    changed: releasedText(plan?.fuelReserve),
    back: 'Recupera el coste y los días que tenías puestos.',
  }),
  fixed: (plan) => ({
    kept: 'Tu lista de gastos fijos y lo que ya está apuntado.',
    changed: `Dejan de apuntarse solos. ${releasedText(plan?.fixedReserve)}`,
    back: 'Siguen desde ese día. Los meses de en medio no se apuntan.',
  }),
  pending: () => ({
    kept: 'La lista de quién te debe dinero.',
    changed: 'Deja de verse en Inicio y en Cuenta. Tu saldo no cambia.',
    back: 'La lista vuelve como estaba.',
  }),
  accounts: () => ({
    kept: 'Tus cuentas y tarjetas, y todos los movimientos.',
    changed: 'Se ve solo el total, que es el mismo, y dejas de elegir con qué pagas.',
    back: 'Vuelven con su saldo. Lo que apuntes mientras tanto cuenta en la principal.',
  }),
  claude: (plan) => ({
    kept: 'Lo que ya apuntó y tu clave, en este dispositivo. Si no vas a volver a usarla, quítala antes con «Quitar clave».',
    changed: `La app deja de poder conectarse con Anthropic. ${releasedText(plan?.claudeReserve)}`,
    back: 'El chat funciona con la misma clave.',
  }),
};

function removalHtml(name) {
  const { kept, changed, back } = REMOVALS[name](calculateBudget(getState(), today()));
  return [['Se queda', kept], ['Cambia', changed], ['Si vuelves a añadirlo', back]].map(([title, text]) => `
    <div><dt class="font-semibold">${title}</dt><dd class="text-muted">${text}</dd></div>`).join('');
}

export function renderOptions() {
  const { options } = getState().settings;
  list.innerHTML = optionListHtml(options);
  showChosenOptions(options);
}

function openDialog(name, isAdding) {
  const { settings } = getState();
  change = { name, isAdding };
  form.reset();
  showError('');
  form.querySelector('#option-title').textContent = isAdding ? `Añadir «${titleOf(name)}»` : `¿Quitar «${titleOf(name)}»?`;
  form.querySelector('#option-removal').innerHTML = isAdding ? '' : removalHtml(name);
  form.querySelectorAll('[data-adding]').forEach((element) => {
    element.hidden = !isAdding || element.dataset.adding !== name;
  });
  if (name === 'vehicle') fillRefuels(fields, settings);
  fields.claudeMonthlyCost.value = toInputValue(settings.claudeMonthlyCost || DEFAULT_CLAUDE_COST);
  form.querySelector('.button-primary').textContent = isAdding ? 'Añadir' : 'Quitar';
  dialog.showModal();
}

// Datos que hay que guardar al añadir cada opción
const ADDITIONS = {
  vehicle: () => readRefuels(fields),
  fixed: () => ({ fixedExpenses: resumeCharges(getState().settings.fixedExpenses, today()) }),
  pending: () => ({}),
  accounts: () => ({}),
  claude: () => ({ claudeMonthlyCost: parseAmount(fields.claudeMonthlyCost.value) }),
};

function findError(name, values) {
  if (name === 'vehicle') return findRefuelError(values, today());
  if (name === 'claude' && !isAmountInRange(values.claudeMonthlyCost)) return `Escribe un importe de 0 a ${formatMoney(MAX_AMOUNT)}.`;
  return '';
}

function addOption(name, showProblem) {
  const values = ADDITIONS[name]();
  const problem = findError(name, values);
  if (problem) {
    showProblem(problem);
    return undefined;
  }
  return runSaving(async () => {
    await saveOption(name, true, values);
    dialog.close();
    showNotice(`Añadido: ${titleOf(name)}.`);
    // Lo siguiente es pegar la clave o añadir la primera tarjeta
    if (name === 'claude') location.hash = '#claude';
    if (name === 'accounts') location.hash = '#account';
  }, showProblem);
}

const removeOption = (name) => runSaving(async () => {
  await saveOption(name, false);
  dialog.close();
  showNotice(`Quitado: ${titleOf(name)}.`);
}, showError);

function changeOption({ target }) {
  const { name, checked: isAdding } = target;
  // El interruptor no se mueve hasta que se guarda
  target.checked = !isAdding;
  const needsNothing = isAdding && ['fixed', 'pending', 'accounts'].includes(name);
  if (needsNothing) addOption(name, showNotice);
  else openDialog(name, isAdding);
}

export function startOptions() {
  list.addEventListener('change', changeOption);
  submitOnce(form, () => (change.isAdding ? addOption(change.name, showError) : removeOption(change.name)));
  form.querySelector('#cancel-option').addEventListener('click', () => dialog.close());
}
