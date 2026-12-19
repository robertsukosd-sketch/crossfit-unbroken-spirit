export const MAX_GROUPS = [
  {
    id: 'lifts',
    tab: 'Weight',
    title: 'Greutăți (1RM)',
    unit: 'kg',
    items: [
      { key: 'back_squat', label: 'Back Squat' },
      { key: 'front_squat', label: 'Front Squat' },
      { key: 'deadlift', label: 'Deadlift' },
      { key: 'clean_jerk', label: 'Clean & Jerk' },
      { key: 'clean', label: 'Clean' },
      { key: 'power_clean', label: 'Power Clean' },
      { key: 'snatch', label: 'Snatch' },
      { key: 'power_snatch', label: 'Power Snatch' },
      { key: 'strict_press', label: 'Strict Press' },
      { key: 'push_press', label: 'Push Press' },
      { key: 'push_jerk', label: 'Push Jerk' },
    ],
  },
  {
    id: 'times',
    tab: 'Speed',
    title: 'Viteze (best time)',
    unit: 'time',
    items: [
      { key: 'row_2k', label: '2k Row' },
      { key: 'row_5k', label: '5k Row' },
      { key: 'run_5k', label: '5k Run' },
    ],
  },
  {
    id: 'reps',
    tab: 'Reps',
    title: 'Repetări (max unbroken)',
    unit: 'reps',
    items: [
      { key: 'ttb', label: 'Toes To Bar' },
      { key: 'c2b', label: 'Chest To Bar' },
      { key: 'pull_ups', label: 'Pull Ups' },
      { key: 'bar_muscle_ups', label: 'Bar Muscle Ups' },
      { key: 'ring_muscle_ups', label: 'Ring Muscle Ups' },
      { key: 'hspu', label: 'Kipping Hand Stand Push Up' },
      { key: 'strict_hspu', label: 'Strict Hand Stand Push Up' },
    ],
  },
];

export function formatMax(value, unit) {
  if (value === null || value === undefined || value === '') return '';
  if (unit === 'kg') return `${Number(value)} kg`;
  if (unit === 'time') {
    const total = Math.round(Number(value));
    return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
  }
  return `${Number(value)} reps`;
}

export function formatMaxInput(value, unit) {
  if (unit === 'time') {
    const total = Math.round(Number(value));
    return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
  }
  return String(Number(value));
}

export function parseGroupInput(text, group) {
  const labels = [...group.items].sort((a, b) => b.label.length - a.label.length);
  const lines = String(text || '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  const entries = [];
  const errors = [];
  const seen = new Set();

  for (const line of lines) {
    const lower = line.toLowerCase();
    const found = labels.find((item) => lower.startsWith(item.label.toLowerCase()));
    if (!found) {
      errors.push(line);
      continue;
    }
    if (seen.has(found.key)) {
      errors.push(`${found.label}: apare de două ori`);
      continue;
    }
    const rest = line
      .slice(found.label.length)
      .trim()
      .replace(/^[:\-–=]\s*/, '')
      .replace(/\s*(kg|reps?)$/i, '')
      .trim();
    const parsed = parseMax(rest, group.unit);
    if (parsed.error) {
      errors.push(`${found.label}: ${parsed.error}`);
      continue;
    }
    seen.add(found.key);
    entries.push({ key: found.key, value: parsed.value });
  }

  return { entries, errors };
}

export function parseMax(input, unit) {
  const raw = String(input ?? '').trim().replace(',', '.');
  if (!raw) return { error: 'Introdu o valoare.' };

  if (unit === 'time') {
    const match = raw.match(/^(\d{1,2}):([0-5]\d)$/);
    if (!match) return { error: 'Format: mm:ss (ex. 7:12)' };
    return { value: Number(match[1]) * 60 + Number(match[2]) };
  }

  const num = Number(raw);
  if (!Number.isFinite(num) || num <= 0) return { error: 'Introdu un număr valid.' };
  if (unit === 'reps') {
    if (!Number.isInteger(num)) return { error: 'Introdu un număr întreg.' };
    return { value: num };
  }
  if (num > 1000) return { error: 'Valoare prea mare.' };
  return { value: Math.round(num * 100) / 100 };
}