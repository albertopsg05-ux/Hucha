// Módulo Claude: guardar la clave de API y chatear.
import { deleteApiKey, getState, saveApiKey } from '../data/store.js';
import { IS_DEMO } from '../edition.js';
import { escapeHtml } from '../format.js';
import { transactionList } from './components.js';
import { runSaving } from './notice.js';

// La demostración responde sola, sin conectarse
const { resetConversation, sendMessage } = await import(IS_DEMO ? '../demo/chat.js' : '../claude/conversation.js');

const KEY_PREFIX = 'sk-ant-';
const GREETING = 'Cuéntame qué has gastado o ingresado, aunque sean varias cosas a la vez, o avísame si viene un mes especial.';

// Al tocar una se escribe en el cuadro, sin enviarla: así se puede cambiar y no gasta crédito
const SUGGESTIONS = ['Ayer 12 € cenando', '¿Cómo voy este mes?', '¿Me puedo permitir una cena de 25 €?', 'El mes que viene necesito 200 €'];

const setup = document.querySelector('#claude-setup');
const chat = document.querySelector('#claude-chat');
const log = document.querySelector('#chat-log');
const keyForm = document.querySelector('#api-key-form');
const chatForm = document.querySelector('#chat-form');
const sendButton = chatForm.querySelector('button');

// Entradas del chat: { kind: 'user' | 'claude' | 'error' | 'plan', text } o { kind: 'transactions', ids }
let entries = [];
let isWaiting = false;

function entryHtml({ kind, text, ids }) {
  if (kind === 'transactions') {
    const saved = getState().transactions.filter(({ id }) => ids.includes(id));
    return `<div class="card"><p class="mb-1 text-sm text-muted">Apuntado. Toca para cambiarlo o borrarlo.</p>${transactionList(saved)}</div>`;
  }
  if (kind === 'plan') return `<p class="card">${escapeHtml(text)}</p>`;
  const styles = { user: 'chat-message-user', claude: 'card', error: 'card text-danger' };
  return `<p class="chat-message ${styles[kind]}">${escapeHtml(text)}</p>`;
}

const suggestionsHtml = () => `<div class="flex flex-wrap gap-2">${SUGGESTIONS.map((text) => `
    <button type="button" class="chip chip-small" data-suggestion>${text}</button>`).join('')}</div>`;

function scrollToEnd() {
  log.scrollTop = log.scrollHeight;
}

export function render() {
  const hasKey = getState().apiKey !== null;
  setup.hidden = hasKey;
  chat.hidden = !hasKey;
  sendButton.disabled = isWaiting;

  const visible = entries.length > 0 ? entries : [{ kind: 'claude', text: GREETING }];
  log.innerHTML = visible.map(entryHtml).join('')
    + (entries.length === 0 && !IS_DEMO ? suggestionsHtml() : '')
    + (isWaiting ? '<p class="text-muted">Pensando…</p>' : '');
}

function addEntry(entry) {
  entries.push(entry);
  render();
  scrollToEnd();
}

async function submitMessage(event) {
  event.preventDefault();
  const field = chatForm.elements.message;
  const text = field.value.trim();
  if (!text || isWaiting) return;

  field.value = '';
  isWaiting = true;
  addEntry({ kind: 'user', text });
  let reply;
  try {
    reply = await sendMessage(text, {
      onTransactions: (ids) => addEntry({ kind: 'transactions', ids }),
      onPlanChange: (change) => addEntry({ kind: 'plan', text: change }),
    });
  } catch (error) {
    console.error(error);
    reply = { text: 'No he podido cargar el chat. Comprueba la conexión y prueba otra vez.', isError: true };
  }
  isWaiting = false;
  addEntry({ kind: reply.isError ? 'error' : 'claude', text: reply.text });
}

function submitKey(event) {
  event.preventDefault();
  const key = keyForm.elements.apiKey.value.trim();
  const error = keyForm.querySelector('[role="alert"]');
  error.textContent = key.startsWith(KEY_PREFIX) ? '' : `La clave tiene que empezar por ${KEY_PREFIX}`;
  if (error.textContent) return;
  runSaving(async () => {
    await saveApiKey(key);
    keyForm.reset();
  });
}

function startOver() {
  if (isWaiting) return;
  entries = [];
  resetConversation();
  render();
}

export function start() {
  keyForm.addEventListener('submit', submitKey);
  chatForm.addEventListener('submit', submitMessage);
  log.addEventListener('click', ({ target }) => {
    if (!target.matches('[data-suggestion]')) return;
    chatForm.elements.message.value = target.textContent;
    chatForm.elements.message.focus();
  });
  // Intro envía y Mayúsculas + Intro hace un salto de línea
  chatForm.elements.message.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' || event.shiftKey || event.isComposing) return;
    event.preventDefault();
    chatForm.requestSubmit();
  });
  document.querySelector('#new-conversation').addEventListener('click', startOver);
  document.querySelector('#delete-api-key').addEventListener('click', () => {
    if (window.confirm('¿Quitar la clave de este dispositivo?')) runSaving(deleteApiKey);
  });
}
