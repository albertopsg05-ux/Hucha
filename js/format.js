// Formatos de texto que se muestran en pantalla.
const monthFormatter = new Intl.DateTimeFormat('es-ES', { month: 'long', year: 'numeric', timeZone: 'UTC' });

// "2026-12" -> "Diciembre de 2026"
export function formatMonth(month) {
  const text = monthFormatter.format(new Date(`${month}-01`));
  return text[0].toUpperCase() + text.slice(1);
}

// "2026-12-22" -> "22/12/2026"
export const formatDate = (isoDate) => isoDate.split('-').reverse().join('/');

// 125050 -> "1.250,50 €". Sin decimales si son cero.
export function formatMoney(cents) {
  return (cents / 100).toLocaleString('es-ES', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
    useGrouping: 'always',
  });
}

const shortMonthFormatter = new Intl.DateTimeFormat('es-ES', { month: 'short', year: 'numeric', timeZone: 'UTC' });
const dayFormatter = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });

// "2026-12-22" -> "Martes, 22 de diciembre"
export function formatLongDate(isoDate) {
  const text = dayFormatter.format(new Date(isoDate));
  return text[0].toUpperCase() + text.slice(1);
}

// "2026-12" -> "Dic 2026"
export function formatShortMonth(month) {
  const text = shortMonthFormatter.format(new Date(`${month}-01`));
  return text[0].toUpperCase() + text.slice(1);
}

// Millonésimas de dólar -> "4,87 $"
export function formatDollars(micros) {
  return `${(micros / 1000000).toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} $`;
}

// Evita que un texto escrito por el usuario se interprete como HTML
export function escapeHtml(text) {
  const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return text.replace(/[&<>"']/g, (character) => entities[character]);
}
