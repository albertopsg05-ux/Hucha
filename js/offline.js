// Uso sin conexión, avisos de versión nueva y protección de los datos guardados.
import { showNotice, showPinnedNotice } from './views/notice.js';

// La versión nueva ya está descargada. Al pulsar «Actualizar» entra y se recarga la página.
function offerUpdate(worker) {
  showPinnedNotice('Hay una versión nueva de Hucha. Tus datos no cambian.', 'Actualizar', () => {
    navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
    worker.postMessage('activate-now');
  });
}

function watchUpdates(registration) {
  // Descargada en otro momento y sin estrenar
  if (registration.waiting && registration.active) offerUpdate(registration.waiting);
  registration.addEventListener('updatefound', () => {
    const worker = registration.installing;
    worker.addEventListener('statechange', () => {
      // Sin una versión activa es la primera instalación: no hay nada que avisar
      if (worker.state === 'installed' && registration.active) offerUpdate(worker);
    });
  });

  // Sin conexión falla y se sigue con la guardada
  const checkForUpdate = () => registration.update().catch(() => {});
  checkForUpdate();
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) checkForUpdate();
  });
}

export async function startOffline() {
  // Con Live Server (http) no se activa: serviría archivos guardados en vez de los recién editados
  if (location.protocol !== 'https:' || !('serviceWorker' in navigator)) return;
  try {
    watchUpdates(await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }));
    // Pide al navegador que no borre los datos si falta espacio
    await navigator.storage?.persist?.();
  } catch (error) {
    console.error(error);
    showNotice('No se ha podido preparar el uso sin conexión.');
  }
}
