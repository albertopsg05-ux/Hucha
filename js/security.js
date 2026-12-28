// Protección que no se puede poner en la política de index.html.

// Otra web podría meter la app en un marco invisible para que se pulsen sus botones sin querer.
// En local (http) se permite, porque algunos visores de VS Code usan un marco.
export const isEmbedded = () => location.protocol === 'https:' && window.top !== window.self;

let isClaudeBlocked = false;

// Sin Claude, la app no se conecta con nadie. La política se suma a la de index.html y no se
// puede quitar: para volver a permitir la conexión hay que recargar la página.
export function blockClaude() {
  if (isClaudeBlocked) return;
  const policy = document.createElement('meta');
  policy.httpEquiv = 'Content-Security-Policy';
  policy.content = "connect-src 'self'";
  document.head.append(policy);
  isClaudeBlocked = true;
}

export function unblockClaude() {
  if (isClaudeBlocked) location.reload();
}
