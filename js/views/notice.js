// Avisos en la parte de arriba de la pantalla. Se quitan deslizándolos hacia arriba.
const VISIBLE_MS = 5000;
// Lo que hay que arrastrar un aviso para que se quite al soltarlo
const DISMISS_PX = 24;
const LEAVE_MS = 180;

const notice = document.querySelector('#notice');
const noticeText = notice.querySelector('#notice-text');
const actionButton = notice.querySelector('#notice-action');
let timer;
// Aviso que se queda hasta que se quita o se pulsa su botón: { text, label, onAction }
let pinned = null;
let dragStart = null;

function display(text, label = '') {
  clearTimeout(timer);
  notice.style.transform = '';
  noticeText.textContent = text;
  actionButton.textContent = label;
  actionButton.hidden = label === '';
  notice.hidden = false;
}

// Al irse un aviso breve vuelve el fijo, si lo hay
function hide() {
  clearTimeout(timer);
  notice.hidden = true;
  if (pinned) display(pinned.text, pinned.label);
}

const isShowingPinned = () => pinned !== null && !actionButton.hidden;

export function showNotice(text) {
  display(text);
  timer = setTimeout(hide, VISIBLE_MS);
}

export function showPinnedNotice(text, label, onAction) {
  const isBriefVisible = !notice.hidden && actionButton.hidden;
  pinned = { text, label, onAction };
  if (!isBriefVisible) display(text, label);
}

function dismiss() {
  if (isShowingPinned()) pinned = null;
  clearTimeout(timer);
  notice.style.transform = 'translateY(-200%)';
  timer = setTimeout(hide, LEAVE_MS);
}

function endDrag(distance) {
  dragStart = null;
  notice.classList.remove('is-dragging');
  if (distance <= -DISMISS_PX) {
    dismiss();
    return;
  }
  notice.style.transform = '';
  if (!isShowingPinned()) timer = setTimeout(hide, VISIBLE_MS);
}

notice.addEventListener('pointerdown', (event) => {
  if (event.target === actionButton) return;
  dragStart = event.clientY;
  clearTimeout(timer);
  notice.classList.add('is-dragging');
  notice.setPointerCapture(event.pointerId);
});
notice.addEventListener('pointermove', ({ clientY }) => {
  if (dragStart !== null) notice.style.transform = `translateY(${Math.min(0, clientY - dragStart)}px)`;
});
notice.addEventListener('pointerup', ({ clientY }) => {
  if (dragStart !== null) endDrag(clientY - dragStart);
});
notice.addEventListener('pointercancel', () => {
  if (dragStart !== null) endDrag(0);
});
actionButton.addEventListener('click', () => {
  const { onAction } = pinned;
  pinned = null;
  hide();
  onAction();
});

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
