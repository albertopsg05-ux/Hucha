// Lo que cada persona elige usar en la app. Quitar una opción solo la oculta y deja de contarla:
// sus datos siguen guardados por si se vuelve a añadir.
export const OPTION_NAMES = ['vehicle', 'fixed', 'pending', 'accounts', 'claude'];

// Lo que viene marcado la primera vez que se abre la app
export const FIRST_OPTIONS = { vehicle: false, fixed: true, pending: true, accounts: false, claude: false };

export const usesOption = (settings, name) => settings.options?.[name] !== false;

export const activeFixedExpenses = (settings) => (usesOption(settings, 'fixed') ? settings.fixedExpenses : []);
export const activePendingMoney = (settings) => (usesOption(settings, 'pending') ? settings.pendingMoney : []);

// Las copias anteriores a la 0.21.0 no dicen qué se usaba: se deduce de los importes, sin quitar
// nada de lo que ya hubiera en la app
export const optionsOfOldBackup = ({ refuelCost, claudeMonthlyCost }, current) => ({
  vehicle: refuelCost > 0 || current?.vehicle === true,
  fixed: true,
  pending: true,
  claude: claudeMonthlyCost > 0 || current?.claude === true,
});
