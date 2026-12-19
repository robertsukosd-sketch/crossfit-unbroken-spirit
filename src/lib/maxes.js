export const MAX_GROUPS = [
  {
    id: 'lifts',
    tab: 'Weight',
    title: 'Lifts (1RM)',
    unit: 'kg',
    items: [
      { key: 'back_squat', label: 'Back Squat' },
      { key: 'front_squat', label: 'Front Squat' },
      { key: 'overhead_squat', label: 'Overhead Squat' },
      { key: 'deadlift', label: 'Deadlift' },
      { key: 'power_clean', label: 'Power Clean' },
      { key: 'clean', label: 'Clean' },
      { key: 'thruster', label: 'Thruster' },
      { key: 'clean_jerk', label: 'Clean & Jerk' },
      { key: 'power_snatch', label: 'Power Snatch' },
      { key: 'snatch', label: 'Snatch' },
      { key: 'strict_press', label: 'Strict Press' },
      { key: 'push_press', label: 'Push Press' },
      { key: 'push_jerk', label: 'Push Jerk' },
      { key: 'bench_press', label: 'Bench Press' },
    ],
  },
  {
    id: 'times',
    tab: 'Speed',
    title: 'Speed (best time)',
    unit: 'time',
    items: [
      { key: 'row_500', label: '500m Row' },
      { key: 'row_2k', label: '2k Row' },
      { key: 'row_5k', label: '5k Row' },
      { key: 'run_400', label: '400m Run' },
      { key: 'run_2k', label: '2k Run' },
      { key: 'run_5k', label: '5k Run' },
      { key: 'bike_cal_1min', label: '1 min. Max Calories Echo Bike', unit: 'cal' },
    ],
  },
  {
    id: 'reps',
    tab: 'Monostructural',
    title: 'Monostructural (max unbroken)',
    unit: 'reps',
    items: [
      { key: 'ttb', label: 'Toes To Bar' },
      { key: 'c2b', label: 'Chest To Bar' },
      { key: 'pull_ups', label: 'Pull Ups' },
      { key: 'bar_muscle_ups', label: 'Bar Muscle Ups' },
      { key: 'ring_muscle_ups', label: 'Ring Muscle Ups' },
      { key: 'hspu', label: 'Kipping HSPU' },
      { key: 'strict_hspu', label: 'Strict HSPU' },
    ],
  },
  {
    id: 'wods',
    tab: 'WODs',
    title: 'WODs (best time)',
    unit: 'time',
    items: [
      {
        key: 'wod_fran',
        label: 'Fran',
        target: 'Under 9 minutes',
        detail: 'For time: 21-15-9 reps of thrusters (95/75 lb) and pull-ups.',
      },
      {
        key: 'wod_grace',
        label: 'Grace',
        target: 'Under 8 minutes',
        detail: 'For time: 30 clean & jerks (135/95 lb).',
      },
      {
        key: 'wod_isabel',
        label: 'Isabel',
        target: 'Under 16 minutes',
        detail: 'For time: 30 snatches (135/95 lb).',
      },
      {
        key: 'wod_diane',
        label: 'Diane',
        target: 'Under 10 minutes',
        detail: 'For time: 21-15-9 reps of deadlifts (225/155 lb) and handstand push-ups.',
      },
      {
        key: 'wod_elizabeth',
        label: 'Elizabeth',
        target: 'Under 14 minutes',
        detail: 'For time: 21-15-9 reps of squat cleans (135/95 lb) and ring dips.',
      },
      {
        key: 'wod_helen',
        label: 'Helen',
        target: '3 rounds, under 16 minutes',
        detail: '3 rounds for time: 400m run, 21 kettlebell swings (50/35 lb), 12 pull-ups.',
      },
      {
        key: 'wod_karen',
        label: 'Karen',
        target: 'Under 15 minutes',
        detail: 'For time: 150 wall ball shots (20/14 lb).',
      },
      {
        key: 'wod_jackie',
        label: 'Jackie',
        target: 'Under 18 minutes',
        detail: 'For time: 1,000m row, 50 thrusters (45/35 lb), 30 pull-ups.',
      },
      {
        key: 'wod_annie',
        label: 'Annie',
        target: 'Under 11 minutes',
        detail: 'For time: 50-40-30-20-10 reps of double-unders and sit-ups.',
      },
      {
        key: 'wod_murph',
        label: 'Murph',
        target: 'For time, 1 mile / 100 / 200 / 300 / 1 mile',
        detail:
          'For time: 1 mile run, 100 pull-ups, 200 push-ups, 300 air squats, 1 mile run (with a 20/14 lb vest).',
      },
      {
        key: 'wod_dt',
        label: 'DT',
        target: '5 rounds, under 15 minutes',
        detail:
          '5 rounds for time: 12 deadlifts, 9 hang power cleans, 6 push jerks (all at 155/105 lb).',
      },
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
  if (unit === 'cal') return `${Number(value)} cal`;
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
      errors.push(`${found.label}: appears twice`);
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
  if (!raw) return { error: 'Enter a value.' };

  if (unit === 'time') {
    const match = raw.match(/^(\d{1,2}):([0-5]\d)$/);
    if (!match) return { error: 'Format: mm:ss (e.g. 7:12)' };
    return { value: Number(match[1]) * 60 + Number(match[2]) };
  }

  const num = Number(raw);
  if (!Number.isFinite(num) || num <= 0) return { error: 'Enter a valid number.' };
  if (unit === 'reps' || unit === 'cal') {
    if (!Number.isInteger(num)) return { error: 'Enter a whole number.' };
    return { value: num };
  }
  if (num > 1000) return { error: 'Value is too high.' };
  return { value: Math.round(num * 100) / 100 };
}