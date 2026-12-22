// Conceptos que trae la app. Los que crea el usuario se guardan en la base de datos.
export const FUEL_CONCEPT_ID = 'fuel';
export const CLAUDE_CONCEPT_ID = 'claude';
export const PAY_CONCEPT_ID = 'pay';

// Tienen su propia reserva, así que no cuentan en el presupuesto de cada mes
export const RESERVED_CONCEPT_IDS = [FUEL_CONCEPT_ID, CLAUDE_CONCEPT_ID];

export const DEFAULT_CONCEPTS = [
  { id: 'outings', name: 'Salidas', type: 'expense' },
  { id: FUEL_CONCEPT_ID, name: 'Combustible', type: 'expense' },
  { id: 'food', name: 'Comida', type: 'expense' },
  { id: 'clothes', name: 'Ropa', type: 'expense' },
  { id: 'gifts', name: 'Regalos', type: 'expense' },
  { id: CLAUDE_CONCEPT_ID, name: 'Claude', type: 'expense' },
  { id: 'other', name: 'Otros', type: 'expense' },
  { id: PAY_CONCEPT_ID, name: 'Paga', type: 'income' },
  { id: 'other-income', name: 'Otros ingresos', type: 'income' },
];
