// Versiones de la app y en qué se diferencian. La completa está en la raíz.
const CLAUDE_FILES = ['js/claude/', 'js/vendor/', 'js/logic/credit.js', 'js/views/claude.js', 'js/views/credit-form.js'];

// La demostración usa su propio chat
const CHAT_FILES = ['js/vendor/', 'js/claude/conversation.js', 'js/claude/prompt.js', 'js/claude/tools.js'];
const DEMO_FILES = ['js/demo/'];

// removedBlocks: marcas de index.html que se quitan. cachePrefix: separa las cachés, así que
// ninguno puede ser el comienzo de otro.
export const EDITIONS = [
  { name: 'completa', folder: '', cachePrefix: 'hucha-', excludedFiles: DEMO_FILES, removedBlocks: [] },
  { name: 'manual', folder: 'manual/', cachePrefix: 'manual-hucha-', excludedFiles: [...CLAUDE_FILES, ...DEMO_FILES], removedBlocks: ['solo-claude'] },
  { name: 'sin-coche', folder: 'sin-coche/', cachePrefix: 'sin-coche-hucha-', excludedFiles: [...CLAUDE_FILES, ...DEMO_FILES], removedBlocks: ['solo-claude', 'solo-coche'] },
  { name: 'demo', folder: 'demo/', title: 'Hucha demo', cachePrefix: 'demo-hucha-', excludedFiles: CHAT_FILES, removedBlocks: [] },
];
