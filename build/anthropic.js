// Partes del SDK oficial de Anthropic que usa la app. `npm run vendor` las reúne
// en js/vendor/anthropic.js, para no depender de una CDN ni de Node en el navegador.
export { default as Anthropic } from '@anthropic-ai/sdk';
export { betaTool } from '@anthropic-ai/sdk/helpers/beta/json-schema';
