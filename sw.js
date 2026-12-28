// Service worker: guarda la app en el dispositivo para que funcione sin conexión.
// precache.js trae la lista de archivos y su versión. Se genera con «npm run build».
importScripts('precache.js');

const { cachePrefix, version, files } = self.PRECACHE;
const CACHE_NAME = cachePrefix + version;

// Se descargan todos los archivos o ninguno, así nunca se mezclan dos versiones
async function saveApp() {
  const cache = await caches.open(CACHE_NAME);
  await cache.addAll(files.map((file) => new Request(file, { cache: 'reload' })));
}

// El dominio de GitHub Pages es común a todos mis proyectos y a las dos versiones: solo se borran cachés de esta
async function deleteOldVersions() {
  const names = await caches.keys();
  const oldNames = names.filter((name) => name.startsWith(cachePrefix) && name !== CACHE_NAME);
  await Promise.all(oldNames.map((name) => caches.delete(name)));
}

async function respond(request) {
  const cache = await caches.open(CACHE_NAME);
  const saved = await cache.match(request, { ignoreSearch: true });
  return saved ?? fetch(request);
}

self.addEventListener('install', (event) => event.waitUntil(saveApp()));

// La versión nueva entra al pulsar «Actualizar» en su aviso, o al cerrar la app del todo y volver a abrirla
self.addEventListener('message', ({ data }) => {
  if (data === 'activate-now') self.skipWaiting();
});

self.addEventListener('activate', (event) => event.waitUntil(deleteOldVersions()));

self.addEventListener('fetch', (event) => {
  const { request } = event;
  // Las llamadas a la API de Claude van siempre por la red
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  event.respondWith(respond(request));
});
