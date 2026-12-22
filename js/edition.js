// La app tiene tres versiones con el mismo código. Las que van en su propia carpeta se
// reconocen por el atributo data-edition que les pone build/pages.js:
// - completa: con el chat de Claude
// - manual: sin Claude
// - sin-coche: sin Claude ni repostajes
const edition = globalThis.document?.documentElement.dataset.edition ?? 'completa';

export const HAS_CLAUDE = edition === 'completa';
export const HAS_VEHICLE = edition !== 'sin-coche';

// Cada versión tiene sus datos. Si se cambia un nombre, los ya guardados dejan de verse.
export const DATABASE_NAME = HAS_CLAUDE ? 'mis-cuentas' : `hucha-${edition}`;
