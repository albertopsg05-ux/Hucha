// Conversación con Claude a través del SDK oficial de Anthropic.
import { addCreditUse, getState } from '../data/store.js';
import { toISODate } from '../logic/dates.js';
import { replyCost } from './pricing.js';
import { buildSnapshot, SYSTEM_PROMPT } from './prompt.js';
import { buildTools } from './tools.js';

const MODEL = 'claude-sonnet-5-6';
const MAX_TOKENS = 8000;
const MAX_STEPS = 6;

// Historial que se envía en cada petición. La API no recuerda nada entre mensajes.
let messages = [];

export function resetConversation() {
  messages = [];
}

function describeError(error, Anthropic) {
  if (error instanceof Anthropic.AuthenticationError) return 'La clave de API no es válida. Pulsa «Quitar clave» y pega una nueva.';
  if (error instanceof Anthropic.RateLimitError) return 'Demasiados mensajes seguidos. Espera un minuto y prueba otra vez.';
  if (error instanceof Anthropic.APIConnectionError) return 'No hay conexión con Claude. Puedes seguir apuntando gastos a mano.';
  if (error instanceof Anthropic.APIError && /credit|billing/i.test(error.message)) {
    return 'Te has quedado sin saldo en la API. Recárgalo en platform.claude.com.';
  }
  return 'No he podido responder. Prueba otra vez dentro de un momento.';
}

function readReply({ content, stop_reason: stopReason }) {
  if (stopReason === 'refusal') return 'No puedo ayudarte con eso. Prueba a decírmelo de otra forma.';
  const text = content.filter(({ type }) => type === 'text').map((block) => block.text).join('\n').trim();
  return text || 'No he terminado la respuesta. Prueba otra vez.';
}

// Devuelve { text, isError }. Los avisos de lo que se va guardando llegan por callbacks.
export async function sendMessage(text, callbacks) {
  // El SDK pesa, así que solo se carga al usar el chat
  const { Anthropic, betaTool } = await import('../vendor/anthropic.js');
  // La clave es del propio usuario y no sale de su dispositivo: por eso se permite usarla en el navegador
  const client = new Anthropic({ apiKey: getState().apiKey, dangerouslyAllowBrowser: true });
  const snapshot = `<datos>${buildSnapshot(toISODate(new Date()))}</datos>`;
  const previousMessages = messages;

  const runner = client.beta.messages.toolRunner({
    model: MODEL,
    max_tokens: MAX_TOKENS,
    max_iterations: MAX_STEPS,
    output_config: { effort: 'medium' },
    cache_control: { type: 'ephemeral' },
    // Si los filtros de seguridad rechazan un mensaje por error, responde otro modelo
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    thread: false,
    system: SYSTEM_PROMPT,
    tools: buildTools(betaTool, callbacks),
    messages: [
      ...messages,
      { role: 'user', content: [{ type: 'text', text: snapshot }, { type: 'text', text }] },
    ],
  });

  let cost = 0;
  try {
    // Un mensaje puede necesitar varias respuestas, una por cada acción que hace Claude
    let reply;
    for await (reply of runner) cost += replyCost(reply.usage);
    messages = reply.stop_reason === 'refusal' ? previousMessages : runner.params.messages;
    return { text: readReply(reply), isError: false };
  } catch (error) {
    console.error(error);
    return { text: describeError(error, Anthropic), isError: true };
  } finally {
    if (cost > 0) await addCreditUse(cost);
  }
}
