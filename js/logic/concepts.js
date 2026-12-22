// Qué conceptos se pueden elegir al apuntar un movimiento.
import { CLAUDE_CONCEPT_ID, DEFAULT_CONCEPTS, FUEL_CONCEPT_ID } from '../data/default-concepts.js';
import { HAS_CLAUDE, HAS_VEHICLE } from '../edition.js';

const UNUSED_IDS = [
  ...(HAS_CLAUDE ? [] : [CLAUDE_CONCEPT_ID]),
  ...(HAS_VEHICLE ? [] : [FUEL_CONCEPT_ID]),
];

const isDefault = (id) => DEFAULT_CONCEPTS.some((concept) => concept.id === id);

// Quita los que no usa esta versión y los de serie que ya había creado la persona con el mismo
// nombre. selectedId se queda siempre: es el del movimiento que se está editando.
export function availableConcepts(concepts, selectedId) {
  const customNames = concepts.filter(({ id }) => !isDefault(id)).map(({ name }) => name.toLowerCase());
  return concepts.filter(({ id, name }) => {
    const isRepeated = isDefault(id) && customNames.includes(name.toLowerCase());
    return id === selectedId || !(UNUSED_IDS.includes(id) || isRepeated);
  });
}

// Los más usados primero. Con los mismos usos se respeta el orden de la lista.
export function sortByUse(concepts, transactions) {
  const uses = Map.groupBy(transactions, ({ conceptId }) => conceptId);
  const countOf = ({ id }) => uses.get(id)?.length ?? 0;
  return concepts.toSorted((a, b) => countOf(b) - countOf(a));
}
