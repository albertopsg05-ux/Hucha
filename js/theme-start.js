// Aplica el aspecto elegido antes de pintar la página, para que no parpadee. Por eso no es un módulo.
(() => {
  const theme = localStorage.getItem('hucha-theme');
  if (theme === 'light' || theme === 'dark') document.documentElement.dataset.theme = theme;
})();
