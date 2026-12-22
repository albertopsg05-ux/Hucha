// Listas por páginas: enseñan solo lo que cabe, para no tener que desplazar la pantalla.
const PAGER_HEIGHT = 48;

// Dibuja en container la página pedida y devuelve la que se ha mostrado.
// rowHeight es el alto de cada fila en píxeles.
export function renderPage(container, { items, rowHeight, page, rowHtml }) {
  const fits = (height) => Math.max(1, Math.floor(height / rowHeight));
  const height = container.clientHeight;
  const size = items.length <= fits(height) ? fits(height) : fits(height - PAGER_HEIGHT);
  const count = Math.max(1, Math.ceil(items.length / size));
  // La página puede haber desaparecido al borrar algo o al girar el móvil
  const current = Math.min(page, count - 1);

  const rows = items.slice(current * size, (current + 1) * size).map(rowHtml).join('');
  const pager = count === 1 ? '' : `
    <div class="flex items-center justify-between border-t border-line">
      <button type="button" class="text-button" data-page="${current - 1}" ${current === 0 ? 'disabled' : ''}>Anterior</button>
      <span class="text-sm text-muted">${current + 1} de ${count}</span>
      <button type="button" class="text-button" data-page="${current + 1}" ${current === count - 1 ? 'disabled' : ''}>Siguiente</button>
    </div>`;
  container.innerHTML = rows + pager;
  return current;
}

export function onPageChange(container, callback) {
  container.addEventListener('click', ({ target }) => {
    if (target.dataset.page) callback(Number(target.dataset.page));
  });
}
