// Elegir la cuenta o tarjeta de un movimiento. Sin cuentas añadidas no se enseña nada.
import { getState } from '../data/store.js';
import { escapeHtml, formatMoney } from '../format.js';
import { accountsWithBalance, overdrawnCard } from '../logic/accounts.js';

export const accountOptionsHtml = () => accountsWithBalance(getState())
  .map(({ id, name, balance }) => `<option value="${id}">${escapeHtml(name)} · ${formatMoney(balance)}</option>`).join('');

// Prepara un <select> dentro de su etiqueta y la esconde si solo hay una cuenta
export function fillAccountSelect(select, selectedId) {
  select.innerHTML = accountOptionsHtml();
  select.value = selectedId;
  select.closest('label').hidden = select.options.length < 2;
}

// Mensaje si una tarjeta se quedara en negativo, o texto vacío
export function overdrawnText(added, previous) {
  const card = overdrawnCard(getState(), added, previous);
  return card ? `En «${card.name}» solo hay ${formatMoney(card.balance)}. Si la has recargado, apunta antes la recarga en Cuenta.` : '';
}
