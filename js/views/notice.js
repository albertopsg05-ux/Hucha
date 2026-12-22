// Aviso breve en la parte de abajo de la pantalla.
const VISIBLE_MS = 5000;

const notice = document.querySelector('#notice');
let timer;

export function showNotice(text) {
  notice.textContent = text;
  notice.hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => { notice.hidden = true; }, VISIBLE_MS);
}

// Ejecuta un guardado y avisa si falla, para no dar por apuntado algo que no lo está.
// showError permite mostrar el fallo en otro sitio, como dentro de un formulario abierto.
export async function runSaving(action, showError = showNotice) {
  try {
    await action();
  } catch (error) {
    console.error(error);
    showError('No se ha podido guardar. Prueba otra vez.');
  }
}
