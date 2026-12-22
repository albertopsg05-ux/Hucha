// Crédito de la API que queda, en millonésimas de dólar.
import { MICROS_PER_DOLLAR } from '../claude/pricing.js';

const LOW_CREDIT = 0.5 * MICROS_PER_DOLLAR;
const MIN_REPLIES_FOR_ESTIMATE = 5;

export const remainingCredit = ({ balance, spent }) => Math.max(0, balance - spent);

export const isCreditLow = (credit) => remainingCredit(credit) < LOW_CREDIT;

// Mensajes que quedan al ritmo actual, o null si aún hay pocos para calcularlo
export function estimatedReplies(credit) {
  if (credit.replies < MIN_REPLIES_FOR_ESTIMATE || credit.spent === 0) return null;
  return Math.floor(remainingCredit(credit) / (credit.spent / credit.replies));
}
