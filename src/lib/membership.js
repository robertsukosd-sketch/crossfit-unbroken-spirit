import { format, isValid, parseISO } from 'date-fns';
import { enUS } from 'date-fns/locale';

/** Returns YYYY-MM-DD one calendar month after the given ISO date. */
export function addCalendarMonth(value) {
  const iso = String(value || '').slice(0, 10);
  const parts = iso.split('-').map(Number);
  if (parts.length !== 3 || !parts[0] || !parts[1] || !parts[2]) return '';
  const [year, month, day] = parts;
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const clampedDay = Math.min(day, lastDay);
  return new Date(Date.UTC(year, month, clampedDay)).toISOString().slice(0, 10);
}

/** Last day the membership is valid: next payment date, else start + one calendar month. */
export function membershipEnd(request) {
  const explicit = String(request?.next_payment_date || '').slice(0, 10);
  if (explicit) return explicit;
  const start = String(request?.approved_date || request?.created_date || '').slice(0, 10);
  return addCalendarMonth(start);
}

export function formatMembershipDate(value) {
  const iso = String(value || '').slice(0, 10);
  if (!iso) return '—';
  const date = parseISO(iso);
  return isValid(date) ? format(date, 'd MMM yyyy', { locale: enUS }) : iso;
}