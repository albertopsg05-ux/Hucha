// Icono y color elegidos para un movimiento: los de su gasto fijo o los de la paga y el sueldo.
// Sin nada elegido devuelve un objeto vacío y se ve el icono del concepto.
export function iconStyle({ fixedExpenses, incomeStyles }, { fixedId, conceptId }) {
  const style = fixedId ? fixedExpenses.find(({ id }) => id === fixedId) : incomeStyles[conceptId];
  return { icon: style?.icon, color: style?.color };
}
