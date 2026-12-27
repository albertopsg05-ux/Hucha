// Selector de icono y color. Se dibuja dentro de un formulario y lo usan varias ventanas.
import { COLOR_OPTIONS, DEFAULT_COLOR, ICON_OPTIONS } from '../data/icon-options.js';
import { conceptIcon } from './concept-icons.js';

const iconOption = ({ id, name }) => `
  <label class="icon-option"><input type="radio" name="icon" value="${id}" class="sr-only" aria-label="${name}">${conceptIcon(id)}</label>`;

const colorOption = ({ id, name }) => `
  <label class="color-option"><input type="radio" name="color" value="${id}" class="sr-only" aria-label="${name}"><span class="icon-tile tile-${id}"></span></label>`;

const PICKER_HTML = `
  <fieldset><legend class="mb-1.5 text-sm">Icono</legend><div class="icon-options">${ICON_OPTIONS.map(iconOption).join('')}</div></fieldset>
  <fieldset class="mt-3"><legend class="mb-1.5 text-sm">Color</legend><div class="color-options">${COLOR_OPTIONS.map(colorOption).join('')}</div></fieldset>`;

// preview: elemento donde se ve el resultado mientras se elige
export function createIconPicker(container, preview) {
  container.innerHTML = PICKER_HTML;

  const read = (name) => container.querySelector(`[name="${name}"]:checked`).value;
  const check = (name, value) => { container.querySelector(`[name="${name}"][value="${value}"]`).checked = true; };
  const getStyle = () => ({ icon: read('icon'), color: read('color') });
  const paintPreview = () => { preview.innerHTML = conceptIcon(read('icon'), getStyle()); };

  container.addEventListener('change', paintPreview);
  return {
    getStyle,
    setStyle({ icon, color = DEFAULT_COLOR }) {
      check('icon', icon);
      check('color', color);
      paintPreview();
    },
  };
}
