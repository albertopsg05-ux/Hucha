// Iconos y colores que se pueden elegir para los gastos fijos, la paga, el sueldo y las cuentas.
// El dibujo de cada icono está en views/concept-icons.js y los colores, en css/input.css.
export const ICON_OPTIONS = [
  { id: 'pay', name: 'Billete' },
  { id: 'job', name: 'Maletín' },
  { id: 'bank', name: 'Banco' },
  { id: 'card', name: 'Tarjeta' },
  { id: 'subscriptions', name: 'Suscripción' },
  { id: 'music', name: 'Música' },
  { id: 'tv', name: 'Televisión' },
  { id: 'games', name: 'Videojuegos' },
  { id: 'cloud', name: 'Nube' },
  { id: 'phone', name: 'Móvil' },
  { id: 'wifi', name: 'Internet' },
  { id: 'home', name: 'Casa' },
  { id: 'power', name: 'Luz' },
  { id: 'water', name: 'Agua' },
  { id: 'insurance', name: 'Seguro' },
  { id: 'health', name: 'Salud' },
  { id: 'sport', name: 'Deporte' },
  { id: 'studies', name: 'Estudios' },
  { id: 'fuel', name: 'Combustible' },
  { id: 'transport', name: 'Transporte' },
  { id: 'travel', name: 'Viajes' },
  { id: 'food', name: 'Comida' },
  { id: 'outings', name: 'Salidas' },
  { id: 'leisure', name: 'Ocio' },
  { id: 'clothes', name: 'Ropa' },
  { id: 'personal-care', name: 'Cuidado personal' },
  { id: 'gifts', name: 'Regalo' },
  { id: 'star', name: 'Estrella' },
  { id: 'tag', name: 'Etiqueta' },
];

export const DEFAULT_COLOR = 'default';
export const COLOR_OPTIONS = [
  { id: DEFAULT_COLOR, name: 'Gris azulado' },
  { id: 'green', name: 'Verde' },
  { id: 'teal', name: 'Turquesa' },
  { id: 'blue', name: 'Azul' },
  { id: 'purple', name: 'Morado' },
  { id: 'pink', name: 'Rosa' },
  { id: 'red', name: 'Rojo' },
  { id: 'orange', name: 'Naranja' },
  { id: 'gold', name: 'Dorado' },
];

const includesId = (options, value) => options.some(({ id }) => id === value);

// Los dos son opcionales: lo guardado antes de poder elegirlos no los tiene
export const isIconStyleValid = ({ icon, color }) => (
  (icon === undefined || includesId(ICON_OPTIONS, icon))
  && (color === undefined || includesId(COLOR_OPTIONS, color))
);

// Icono de serie de un concepto. Los que crea el usuario llevan una etiqueta.
export const defaultIcon = (conceptId) => (includesId(ICON_OPTIONS, conceptId) ? conceptId : 'tag');
