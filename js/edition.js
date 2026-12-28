// La app se publica en varias direcciones con el mismo código. Las que van en su propia carpeta
// se reconocen por el atributo data-edition que les pone build/pages.js:
// - completa: la principal, la que se comparte
// - manual y sin-coche: direcciones antiguas. Se mantienen para quien instaló la app desde ellas,
//   porque sus datos están guardados con ese nombre
// - demo: datos inventados y un chat de ejemplo
const edition = globalThis.document?.documentElement.dataset.edition ?? 'completa';

export const IS_DEMO = edition === 'demo';

// Hasta la 0.20.0 no se podía elegir: cada dirección tenía unas opciones fijas
export const PREVIOUS_OPTIONS = {
  vehicle: edition !== 'sin-coche',
  fixed: true,
  pending: true,
  // Es de la 0.23.0: quien ya usaba la app la ve igual hasta que la añada
  accounts: false,
  claude: edition === 'completa' || IS_DEMO,
};

// Cada dirección tiene sus datos. Si se cambia un nombre, los ya guardados dejan de verse.
export const DATABASE_NAME = edition === 'completa' ? 'mis-cuentas' : `hucha-${edition}`;
