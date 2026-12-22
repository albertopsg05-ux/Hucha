// La app tiene cuatro versiones con el mismo código. Las que van en su propia carpeta se
// reconocen por el atributo data-edition que les pone build/pages.js:
// - completa: con el chat de Claude
// - manual: sin Claude
// - sin-coche: sin Claude ni repostajes
// - demo: como la completa, con datos inventados y un chat de ejemplo
const edition = globalThis.document?.documentElement.dataset.edition ?? 'completa';

export const IS_DEMO = edition === 'demo';
export const HAS_CLAUDE = edition === 'completa' || IS_DEMO;
export const HAS_VEHICLE = edition !== 'sin-coche';

// Cada versión tiene sus datos. Si se cambia un nombre, los ya guardados dejan de verse.
export const DATABASE_NAME = edition === 'completa' ? 'mis-cuentas' : `hucha-${edition}`;
