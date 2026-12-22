// Cada cuánto se recuerda guardar una copia. Los datos solo están en el dispositivo.
import { daysBetween } from './dates.js';

export const DAYS_BETWEEN_BACKUPS = 15;

// Sin copias todavía, se cuenta desde que se empezó a usar la app
export function isBackupDue({ settings, transactions, lastBackup }, today) {
  if (!settings || transactions.length === 0) return false;
  return daysBetween(lastBackup ?? settings.startDate, today) >= DAYS_BETWEEN_BACKUPS;
}
