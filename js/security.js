// Protección que no se puede poner en la política de index.html.

// Otra web podría meter la app en un marco invisible para que se pulsen sus botones sin querer.
// En local (http) se permite, porque algunos visores de VS Code usan un marco.
export const isEmbedded = () => location.protocol === 'https:' && window.top !== window.self;
