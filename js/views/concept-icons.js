// Dibujo de cada concepto. Los que crea el usuario llevan una etiqueta.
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
};
PATHS['gifts-received'] = PATHS.gifts;
const DEFAULT_PATH = 'M4 4h8l8.500 8.500-8 8L4 12zM8.500 8.500h.01';

export const conceptIcon = (conceptId) => `
  <span class="icon-tile" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="${PATHS[conceptId] ?? DEFAULT_PATH}"/></svg></span>`;
