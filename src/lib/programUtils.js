import { format, parseISO, isValid } from 'date-fns';
import { enUS } from 'date-fns/locale';

export function todayISO() {
  const d = new Date();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${month}-${day}`;
}

export function formatProgramDate(value) {
  if (!value) return '';
  const parsed = parseISO(value);
  if (!isValid(parsed)) return value;
  const text = format(parsed, 'EEEE, d MMMM yyyy', { locale: enUS });
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function formatShortDate(value) {
  if (!value) return '';
  const parsed = parseISO(value);
  if (!isValid(parsed)) return value;
  return format(parsed, 'd MMM', { locale: enUS });
}

export function dateFromFilename(name) {
  const value = String(name || '');
  let match = value.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (match) {
    return `${match[1]}-${match[2].padStart(2, '0')}-${match[3].padStart(2, '0')}`;
  }
  match = value.match(/(\d{1,2})[.\-_](\d{1,2})[.\-_](\d{4})/);
  if (match) {
    return `${match[3]}-${match[2].padStart(2, '0')}-${match[1].padStart(2, '0')}`;
  }
  return '';
}