// Los importes se guardan siempre en céntimos (números enteros).

// Convierte lo que se escribe ("12,50", "1.200", "-3") en céntimos. Devuelve null si no es válido.
export function parseAmount(text) {
  let clean = text.trim().replace(/[€\s]/g, '').replace('−', '-');
  const usesThousandsDots = /^-?\d{1,3}(\.\d{3})+$/.test(clean);
  if (clean.includes(',') || usesThousandsDots) clean = clean.replaceAll('.', '').replace(',', '.');
  if (!/^-?\d{1,7}(\.\d{1,2})?$/.test(clean)) return null;
  return Math.round(Number(clean) * 100);
}

// Céntimos a texto editable: 1250 -> "12,50"
export function toInputValue(cents) {
  const decimals = cents % 100 === 0 ? 0 : 2;
  return (cents / 100).toFixed(decimals).replace('.', ',');
}
