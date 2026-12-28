// Direcciones en las que se publica la app. Todas llevan el mismo código, menos la demostración.
// manual/ y sin-coche/ son antiguas: se mantienen para quien instaló la app desde ellas.
const DEMO_FILES = ['js/demo/'];

// La demostración usa su propio chat
const CHAT_FILES = ['js/vendor/', 'js/claude/conversation.js', 'js/claude/prompt.js', 'js/claude/tools.js'];

// cachePrefix: separa las cachés, así que ninguno puede ser el comienzo de otro
export const EDITIONS = [
  { name: 'completa', folder: '', cachePrefix: 'hucha-', excludedFiles: DEMO_FILES },
  { name: 'manual', folder: 'manual/', cachePrefix: 'manual-hucha-', excludedFiles: DEMO_FILES },
  { name: 'sin-coche', folder: 'sin-coche/', cachePrefix: 'sin-coche-hucha-', excludedFiles: DEMO_FILES },
  { name: 'demo', folder: 'demo/', title: 'Hucha demo', cachePrefix: 'demo-hucha-', excludedFiles: CHAT_FILES },
];
