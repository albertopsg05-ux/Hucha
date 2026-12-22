// Chat de ejemplo: sustituye a claude/conversation.js en la versión de demostración.
// No se conecta con Claude ni gasta crédito. Reconoce importes y algunas palabras.
import { getState, saveTransaction } from '../data/store.js';
import { monthOf, toISODate } from '../logic/dates.js';

const MAX_AMOUNTS = 5;
const WAIT_MS = 700;

const KEYWORDS = [
  ['fuel', /gasolina|repost|combustible/i],
  ['outings', /cen(a|é|ando)|bar|copa|fiesta|sal(í|ir|ida)/i],
  ['food', /com(er|ida|í)|café|desayun|merienda|bocadillo|super/i],
  ['clothes', /ropa|camiseta|pantal|zapat|sudadera/i],
  ['transport', /bus|autobús|metro|tren|taxi/i],
  ['leisure', /cine|concierto|entrada/i],
  ['gifts', /regalo|cumple/i],
];

const EXAMPLE_REPLY = 'Esto es un ejemplo y no estoy conectado. Prueba con «12 € cenando y 3,50 de merienda» y verás cómo se apunta. En la versión de verdad también respondo dudas y ajusto el presupuesto de cada mes.';

// Cada importe se queda con las palabras que tiene cerca, hasta el siguiente
function readExpenses(text) {
  const parts = text.split(/\s+y\s+|[,;]\s+|\.\s+/i);
  return parts.flatMap((part) => {
    const amount = part.match(/\d{1,4}(?:[.,]\d{1,2})?/)?.[0];
    const cents = amount ? Math.round(Number(amount.replace(',', '.')) * 100) : 0;
    if (cents === 0) return [];
    const conceptId = KEYWORDS.find(([, pattern]) => pattern.test(part))?.[0] ?? 'other';
    return [{ amount: cents, conceptId }];
  }).slice(0, MAX_AMOUNTS);
}

export function resetConversation() {}

export async function sendMessage(text, { onTransactions }) {
  await new Promise((resolve) => { setTimeout(resolve, WAIT_MS); });
  const date = toISODate(new Date());
  const transactions = readExpenses(text).map((expense, index) => ({
    id: crypto.randomUUID(), type: 'expense', ...expense, date, note: '', createdAt: Date.now() + index,
  }));
  if (transactions.length === 0) return { text: EXAMPLE_REPLY, isError: false };

  for (const transaction of transactions) await saveTransaction(transaction);
  onTransactions(transactions.map(({ id }) => id));
  const count = getState().transactions.filter((transaction) => monthOf(transaction.date) === monthOf(date)).length;
  return { text: `Respuesta de ejemplo: apuntado con fecha de hoy. Este mes llevas ${count} movimientos.`, isError: false };
}
