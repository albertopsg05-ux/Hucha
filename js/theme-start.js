// Aplica el aspecto elegido antes de pintar la página, para que no parpadee. Por eso no es un módulo.
(() => {
  const isDemo = document.documentElement.dataset.edition === 'demo';
  const theme = localStorage.getItem(isDemo ? 'hucha-demo-theme' : 'hucha-theme');
  if (theme === 'light' || theme === 'dark') document.documentElement.dataset.theme = theme;
})();
