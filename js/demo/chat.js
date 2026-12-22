// Chat de ejemplo: sustituye a claude/conversation.js en la versión de demostración.
// No se conecta con Claude ni gasta crédito: solo se pueden mandar estos mensajes, una vez cada uno.
import { getState, saveMonthBudget, saveTransaction } from '../data/store.js';
import { formatMoney, formatMonth } from '../format.js';
import { calculateBudget } from '../logic/budget.js';
import { addDays, monthOf, nextMonth, toISODate } from '../logic/dates.js';

const WAIT_MS = 700;
const DINNER = 2500;
const TRIP_BUDGET = 20000;

const today = () => toISODate(new Date());

async function record(movements, { onTransactions }) {
  const transactions = movements.map((movement, index) => ({
    id: crypto.randomUUID(), createdAt: Date.now() + index, ...movement,
  }));
  for (const transaction of transactions) await saveTransaction(transaction);
  onTransactions(transactions.map(({ id }) => id));
}

// Cada ejemplo hace el cambio en la app, si lo hay, y devuelve la respuesta
const EXAMPLES = [
  {
    text: 'Ayer 12,50 € cenando y 3 € de merienda',
    async answer(callbacks) {
      const date = addDays(today(), -1);
      await record([
        { type: 'expense', amount: 1250, conceptId: 'outings', date, note: 'Cena' },
        { type: 'expense', amount: 300, conceptId: 'food', date, note: 'Merienda' },
      ], callbacks);
      return 'Apuntado. Son 15,50 € de ayer.';
    },
  },
  {
    text: 'Mi abuela me ha dado 40 €',
    async answer(callbacks) {
      await record([{ type: 'income', amount: 4000, conceptId: 'gifts-received', date: today(), note: 'Abuela' }], callbacks);
      return 'Apuntado como ingreso. Lo reparto entre los meses que quedan hasta tu meta.';
    },
  },
  {
    text: 'El mes que viene viajo y necesito 200 €',
    async answer({ onPlanChange }) {
      const month = nextMonth(monthOf(today()));
      await saveMonthBudget(month, TRIP_BUDGET);
      onPlanChange(`${formatMonth(month)}: presupuesto de ${formatMoney(TRIP_BUDGET)}`);
      return 'Hecho. He reajustado los demás meses para que sigas llegando a tu meta. Lo tienes en Presupuesto.';
    },
  },
  {
    text: '¿Me puedo permitir una cena de 25 €?',
    async answer() {
      const { remaining } = calculateBudget(getState(), today());
      const left = `Este mes te quedan ${formatMoney(Math.max(0, remaining))}`;
      return remaining >= DINNER
        ? `Sí. ${left}, así que después de la cena tendrías ${formatMoney(remaining - DINNER)}.`
        : `Mejor espera al mes que viene. ${left}, y lo que gastes de más saldría de los meses siguientes.`;
    },
  },
];

const chatForm = document.querySelector('#chat-form');
const panel = document.createElement('div');
const sent = new Set();

function renderExamples(isWaiting = false) {
  const available = EXAMPLES.filter(({ text }) => !sent.has(text));
  const help = available.length > 0
    ? 'Aquí solo puedes mandar estos ejemplos: toca uno.'
    : 'Ya has probado todos los ejemplos. Toca «Empezar de nuevo» para repetirlos.';
  panel.innerHTML = `
    <p class="text-sm"><strong class="font-semibold">En la app con Claude integrado, los mensajes se escriben libremente.</strong> ${help}</p>${available.map(({ text }) => `
    <button type="button" class="chip chip-small text-left" data-example="${text}" ${isWaiting ? 'disabled' : ''}>${text}</button>`).join('')}`;
}

// Cambia el cuadro de texto por los ejemplos
export function startExamples() {
  panel.id = 'chat-examples';
  panel.className = 'grid justify-items-start gap-2 border-t border-line py-3';
  chatForm.hidden = true;
  chatForm.after(panel);
  // Aquí no hay ninguna clave que quitar
  document.querySelector('#delete-api-key').hidden = true;
  panel.addEventListener('click', ({ target }) => {
    const { example } = target.dataset;
    if (!example) return;
    chatForm.elements.message.value = example;
    chatForm.requestSubmit();
  });
  renderExamples();
}

export function resetConversation() {
  sent.clear();
  renderExamples();
}

export async function sendMessage(message, callbacks) {
  sent.add(message);
  renderExamples(true);
  await new Promise((resolve) => { setTimeout(resolve, WAIT_MS); });
  try {
    const example = EXAMPLES.find(({ text }) => text === message);
    return { text: await example.answer(callbacks), isError: false };
  } finally {
    renderExamples();
  }
}
