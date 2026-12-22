// Uso sin conexión y protección de los datos guardados.
import { showNotice } from './views/notice.js';

export async function startOffline() {
  // Con Live Server (http) no se activa: serviría archivos guardados en vez de los recién editados
  if (location.protocol !== 'https:' || !('serviceWorker' in navigator)) return;
  try {
    const registration = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' });
    // Busca una versión nueva en cada arranque. Sin conexión falla y se sigue con la guardada.
    registration.update().catch(() => {});
    // Pide al navegador que no borre los datos si falta espacio
    await navigator.storage?.persist?.();
  } catch (error) {
    console.error(error);
    showNotice('No se ha podido preparar el uso sin conexión.');
  }
}
