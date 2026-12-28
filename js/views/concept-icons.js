// Dibujo de cada concepto y de los demás iconos que se pueden elegir.
import { DEFAULT_COLOR } from '../data/icon-options.js';

const PATHS = {
  outings: 'M5 4h14l-7 8zM12 12v8M8 20h8',
  food: 'M7 3v7a2.5 2.5 0 0 0 5 0V3M9.500 3v18M17 3c-2 1.500-2.500 4-2.500 8H17zM17 11v10',
  fuel: 'M5 20V5h9v15M3 20h13M8 9h3M14 11h2v5a1.500 1.500 0 0 0 3 0V9l-3-3',
  transport: 'M5 5h14v12H5zM5 11h14M8 17v2.500M16 17v2.500M8.500 14h.01M15.500 14h.01',
  clothes: 'M8 4 3 7l2 4 2-1v10h10V10l2 1 2-4-5-3a4 4 0 0 1-8 0z',
  subscriptions: 'M4 12a8 8 0 0 1 14-5.300L20 9M20 4v5h-5M20 12a8 8 0 0 1-14 5.300L4 15M4 20v-5h5',
  leisure: 'M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4zM14 7v10',
  sport: 'M3 10v4M6 7v10M18 7v10M21 10v4M6 12h12',
  studies: 'M12 7c-2-1.700-5-2-8-2v13c3 0 6 .3 8 2 2-1.700 5-2 8-2V5c-3 0-6 .3-8 2zM12 7v13',
  travel: 'M4 8h16v11H4zM9 8V5h6v3M9 8v11M15 8v11',
  phone: 'M7 3h10v18H7zM11 18h2',
  'personal-care': 'M6 8.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5zM6 20.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5zM8 7.500 20 18M8 16.500 20 6',
  gifts: 'M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7C9 7 7.500 6 7.500 4.700 7.500 2.500 11 2.500 12 7c1-4.500 4.500-4.500 4.500-2.300C16.500 6 15 7 12 7z',
  claude: 'M4 5h16v11h-9l-4.500 4v-4H4z',
  other: 'M6 12h.01M12 12h.01M18 12h.01',
  pay: 'M3 7h18v10H3zM12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
  job: 'M4 8h16v11H4zM9 8V5h6v3M4 13h16',
  'other-income': 'M12 5v14M5 12h14',
  card: 'M3 6h18v12H3zM3 10h18M7 14.500h3',
  transfer: 'M4 8h15M15 4l4 4-4 4M20 16H5M9 12l-4 4 4 4',
  bank: 'M3 9l9-5 9 5zM5 9v8M10 9v8M14 9v8M19 9v8M3 20h18',
  music: 'M9 18V6l11-2v12M9 18a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0zM20 16a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0z',
  tv: 'M3 6h18v11H3zM8 21h8M12 17v4',
  games: 'M7 7h10a4 4 0 0 1 4 4l.500 5a2.300 2.300 0 0 1-4.200 1.500L15.500 15h-7l-1.800 2.500A2.300 2.300 0 0 1 2.500 16L3 11a4 4 0 0 1 4-4zM8 9.500v3M6.500 11h3M15.500 11h.01M17.500 11h.01',
  cloud: 'M7 18a4 4 0 0 1-.500-8 5.500 5.500 0 0 1 10.700-.800A4.400 4.400 0 0 1 17 18z',
  wifi: 'M3 9.500a13 13 0 0 1 18 0M6 13a8.500 8.500 0 0 1 12 0M9 16.300a4.300 4.300 0 0 1 6 0M12 19.500h.01',
  home: 'M4 11 12 4l8 7v9h-5v-6H9v6H4z',
  power: 'M13 3 5 13.500h6L10 21l9-11h-6.500z',
  water: 'M12 3.500c3.500 4 6 7 6 10.200a6 6 0 0 1-12 0c0-3.200 2.500-6.200 6-10.200z',
  insurance: 'M12 3l8 3v5.500c0 4.500-3.300 7.700-8 9.500-4.700-1.800-8-5-8-9.500V6zM8.500 12l2.500 2.500 4.500-5',
  health: 'M12 20C6.500 16 3.500 13 3.500 9.200A4.400 4.400 0 0 1 12 7.500a4.400 4.400 0 0 1 8.500 1.700C20.500 13 17.500 16 12 20z',
  star: 'M12 3.500l2.600 5.400 5.900.800-4.300 4.100 1 5.900-5.200-2.800-5.200 2.800 1-5.900L3.500 9.700l5.900-.800z',
  tag: 'M4 4h8l8.500 8.500-8 8L4 12zM8.500 8.500h.01',
};
PATHS['gifts-received'] = PATHS.gifts;

// El segundo parámetro es el icono y el color que haya elegido la persona, si los hay
export const conceptIcon = (conceptId, { icon, color = DEFAULT_COLOR } = {}) => `
  <span class="icon-tile tile-${color}" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="${PATHS[icon ?? conceptId] ?? PATHS.tag}"/></svg></span>`;
