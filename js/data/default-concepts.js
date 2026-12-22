// Conceptos que trae la app. Los que crea el usuario se guardan en la base de datos.
export const FUEL_CONCEPT_ID = 'fuel';
export const CLAUDE_CONCEPT_ID = 'claude';
export const PAY_CONCEPT_ID = 'pay';
export const SALARY_CONCEPT_ID = 'job';

// Tienen su propia reserva, así que no cuentan en el presupuesto de cada mes
export const RESERVED_CONCEPT_IDS = [FUEL_CONCEPT_ID, CLAUDE_CONCEPT_ID];

// Pensados para alguien de unos 19 años. Los id no se cambian: los movimientos guardados los usan.
export const DEFAULT_CONCEPTS = [
  { id: 'outings', name: 'Salidas', type: 'expense' },
  { id: 'food', name: 'Comida', type: 'expense' },
  { id: FUEL_CONCEPT_ID, name: 'Combustible', type: 'expense' },
  { id: 'transport', name: 'Transporte', type: 'expense' },
  { id: 'clothes', name: 'Ropa', type: 'expense' },
  { id: 'subscriptions', name: 'Suscripciones', type: 'expense' },
  { id: 'leisure', name: 'Ocio', type: 'expense' },
  { id: 'sport', name: 'Deporte', type: 'expense' },
  { id: 'studies', name: 'Estudios', type: 'expense' },
  { id: 'travel', name: 'Viajes', type: 'expense' },
  { id: 'phone', name: 'Móvil', type: 'expense' },
  { id: 'personal-care', name: 'Cuidado personal', type: 'expense' },
  { id: 'gifts', name: 'Regalos', type: 'expense' },
  { id: CLAUDE_CONCEPT_ID, name: 'Claude', type: 'expense' },
  { id: 'other', name: 'Otros', type: 'expense' },
  { id: PAY_CONCEPT_ID, name: 'Paga', type: 'income' },
  { id: SALARY_CONCEPT_ID, name: 'Sueldo', type: 'income' },
  { id: 'gifts-received', name: 'Dinero regalado', type: 'income' },
  { id: 'other-income', name: 'Otros ingresos', type: 'income' },
];
