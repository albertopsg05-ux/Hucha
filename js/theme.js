// Aspecto de la app: automático (el del dispositivo), claro u oscuro.
// Se guarda en localStorage, y no con el resto de datos, para poder leerlo antes de pintar la página.
// Si cambia STORAGE_KEY, hay que cambiarlo también en theme-start.js.
const STORAGE_KEY = document.documentElement.dataset.edition === 'demo' ? 'hucha-demo-theme' : 'hucha-theme';
const AUTOMATIC = 'auto';

const root = document.documentElement;
const barColors = [...document.querySelectorAll('meta[name="theme-color"]')]
  .map((element) => ({ element, original: element.content }));

export const currentTheme = () => root.dataset.theme ?? AUTOMATIC;

// La barra de estado del móvil toma el mismo fondo que la app
export function paintStatusBar() {
  const isAutomatic = currentTheme() === AUTOMATIC;
  const surface = getComputedStyle(document.body).backgroundColor;
  barColors.forEach(({ element, original }) => { element.content = isAutomatic ? original : surface; });
}

export function setTheme(theme) {
  if (theme === AUTOMATIC) {
    localStorage.removeItem(STORAGE_KEY);
    delete root.dataset.theme;
  } else {
    localStorage.setItem(STORAGE_KEY, theme);
    root.dataset.theme = theme;
  }
  paintStatusBar();
}
