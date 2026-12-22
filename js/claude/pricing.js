// Coste de cada respuesta de la API. Se calcula en millonésimas de dólar para no usar decimales:
// un precio de 2 $ por millón de tokens son justo 2 millonésimas por token.
// Precios de Claude Sonnet 5.6: https://platform.claude.com/docs/en/about-claude/pricing
const PRICE = { input: 2, output: 10, cacheWrite: 2.5, cacheRead: 0.1 };

export const MICROS_PER_DOLLAR = 1000000;

function tokensCost(usage) {
  return usage.input_tokens * PRICE.input
    + usage.output_tokens * PRICE.output
    + (usage.cache_creation_input_tokens ?? 0) * PRICE.cacheWrite
    + (usage.cache_read_input_tokens ?? 0) * PRICE.cacheRead;
}

export function replyCost(usage) {
  // Si ha habido varios intentos en una misma respuesta, cada uno se cobra aparte
  const parts = usage.iterations?.length > 0 ? usage.iterations : [usage];
  return Math.round(parts.reduce((total, part) => total + tokensCost(part), 0));
}
