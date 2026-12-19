export const MAX_CONTENT_CHARS = 12000;

export const DAY_NAMES = ['Luni', 'Marți', 'Miercuri', 'Joi', 'Vineri', 'Sâmbătă', 'Duminică'];

export const YT_REGEX =
  /https?:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?[^\s]*v=[^\s&]+[^\s]*|shorts\/[^\s]+|live\/[^\s]+|embed\/[^\s]+)|youtu\.be\/[^\s]+)/gi;

function codePoint(value, radix) {
  const n = parseInt(value, radix);
  return Number.isFinite(n) && n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : '';
}

export function decodeXml(value) {
  return String(value)
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => codePoint(hex, 16))
    .replace(/&#(\d+);/g, (_, dec) => codePoint(dec, 10))
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');
}

export function escapeXml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/** Splits YouTube links out of content lines, keeping the rest as section text. */
export function extractLinks(lines) {
  const urls = [];
  const keptLines = [];
  for (const line of lines) {
    if (!line.trim()) {
      if (keptLines.length && keptLines[keptLines.length - 1] !== '') keptLines.push('');
      continue;
    }
    const found = line.match(YT_REGEX) || [];
    for (const raw of found) {
      const url = raw.replace(/[)\].,;]+$/, '');
      if (!urls.includes(url)) urls.push(url);
    }
    const without = line.replace(YT_REGEX, '').replace(/\s{2,}/g, ' ').trim();
    const stripped = without.replace(/^[-–•*]\s*$/, '').trim();
    if (!stripped) continue;
    if (/^(https?:\/\/)?(www\.)?(youtube\.com|youtu\.be)/i.test(stripped)) continue;
    keptLines.push(without);
  }
  return {
    content: keptLines.join('\n').slice(0, MAX_CONTENT_CHARS),
    youtube_links: urls.map((url) => ({ url, label: '' })),
  };
}

/** Validates calendar parts and returns an ISO date (YYYY-MM-DD), or ''. */
export function isoFromParts(year, month, day) {
  const y = Number(year);
  const m = Number(month);
  const d = Number(day);
  if (!Number.isInteger(y) || y < 2000 || y > 2100) return '';
  if (!Number.isInteger(m) || m < 1 || m > 12) return '';
  if (!Number.isInteger(d) || d < 1 || d > 31) return '';
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return '';
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

export function addDaysIso(iso, days) {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`;
}

/** Romanian day label matching the weekly schedule files, e.g. "Luni, 21.12.2026". */
export function roDayLabel(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const dayName = DAY_NAMES[(dt.getUTCDay() + 6) % 7];
  return `${dayName}, ${String(d).padStart(2, '0')}.${String(m).padStart(2, '0')}.${y}`;
}