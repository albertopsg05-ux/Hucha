// Qué conceptos se pueden elegir al apuntar un movimiento.
import { CLAUDE_CONCEPT_ID, DEFAULT_CONCEPTS, FUEL_CONCEPT_ID } from '../data/default-concepts.js';
import { usesOption } from './options.js';

const unusedIds = (settings) => [
  ...(usesOption(settings, 'claude') ? [] : [CLAUDE_CONCEPT_ID]),
  ...(usesOption(settings, 'vehicle') ? [] : [FUEL_CONCEPT_ID]),
];

const isDefault = (id) => DEFAULT_CONCEPTS.some((concept) => concept.id === id);

// Quita los de las opciones que no se usan y los de serie que ya había creado la persona con el mismo
// nombre. selectedId se queda siempre: es el del movimiento que se está editando.
export function availableConcepts({ concepts, settings }, selectedId) {
  const unused = unusedIds(settings);
  const customNames = concepts.filter(({ id }) => !isDefault(id)).map(({ name }) => name.toLowerCase());
  return concepts.filter(({ id, name }) => {
    const isRepeated = isDefault(id) && customNames.includes(name.toLowerCase());
    return id === selectedId || !(unused.includes(id) || isRepeated);
  });
}

// Los más usados primero. Con los mismos usos se respeta el orden de la lista.
export function sortByUse(concepts, transactions) {
  const uses = Map.groupBy(transactions, ({ conceptId }) => conceptId);
  const countOf = ({ id }) => uses.get(id)?.length ?? 0;
  return concepts.toSorted((a, b) => countOf(b) - countOf(a));
}
