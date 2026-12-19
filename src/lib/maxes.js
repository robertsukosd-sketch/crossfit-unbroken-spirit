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
    title: 'WODs (best score)',
    unit: 'time',
    items: [
      {
        key: 'wod_amanda',
        label: 'Amanda',
        target: 'For time, under 14 minutes',
        movements: ['9-7-5 Muscle-Ups', '9-7-5 Squat Snatches (135/95 lb)'],
      },
      {
        key: 'wod_angie',
        label: 'Angie',
        target: 'For time, under 28 minutes',
        movements: ['100 Pull-Ups', '100 Push-Ups', '100 Sit-Ups', '100 Air Squats'],
      },
      {
        key: 'wod_annie',
        label: 'Annie',
        target: 'For time, under 11 minutes',
        movements: ['50-40-30-20-10 Double-Unders', '50-40-30-20-10 Sit-Ups'],
      },
      {
        key: 'wod_barbara',
        label: 'Barbara',
        target: '5 rounds for time, under 8 minutes per round',
        movements: [
          '20 Pull-Ups',
          '30 Push-Ups',
          '40 Sit-Ups',
          '50 Air Squats',
          '3 Minutes Rest Between Rounds',
        ],
      },
      {
        key: 'wod_candy',
        label: 'Candy',
        target: '5 rounds for time, under 38 minutes',
        movements: ['20 Pull-Ups', '40 Push-Ups', '60 Air Squats'],
      },
      {
        key: 'wod_chelsea',
        label: 'Chelsea',
        target: '20 rounds (EMOM for 30 minutes)',
        unit: 'rounds',
        movements: ['Every Minute on the Minute:', '5 Pull-Ups', '10 Push-Ups', '15 Air Squats'],
      },
      {
        key: 'wod_cindy',
        label: 'Cindy',
        target: '12 rounds (AMRAP in 20 minutes)',
        unit: 'rounds',
        movements: ['AMRAP in 20 Minutes:', '5 Pull-Ups', '10 Push-Ups', '15 Air Squats'],
      },
      {
        key: 'wod_diane',
        label: 'Diane',
        target: 'For time, under 10 minutes',
        movements: ['21-15-9 Deadlifts (225/155 lb)', '21-15-9 Handstand Push-Ups'],
      },
      {
        key: 'wod_elizabeth',
        label: 'Elizabeth',
        target: 'For time, under 14 minutes',
        movements: ['21-15-9 Squat Cleans (135/95 lb)', '21-15-9 Ring Dips'],
      },
      {
        key: 'wod_eva',
        label: 'Eva',
        target: '5 rounds for time, under 70 minutes',
        movements: ['800m Run', '30 Kettlebell Swings (2 pood)', '30 Pull-Ups'],
      },
      {
        key: 'wod_fran',
        label: 'Fran',
        target: 'For time, under 9 minutes',
        movements: ['21-15-9 Thrusters (95/75 lb)', '21-15-9 Pull-Ups'],
      },
      {
        key: 'wod_grace',
        label: 'Grace',
        target: 'For time, under 8 minutes',
        movements: ['30 Clean & Jerks (135/95 lb)'],
      },
      {
        key: 'wod_gwen',
        label: 'Gwen',
        target: '15-12-9 reps for load, 390 lb',
        unit: 'lb',
        movements: [
          'Clean & Jerks (unbroken, touch and go)',
          'Same load for all three sets',
          'Rest as needed between sets',
        ],
      },
      {
        key: 'wod_helen',
        label: 'Helen',
        target: '3 rounds for time, under 16 minutes',
        movements: ['400m Run', '21 Kettlebell Swings (50/35 lb)', '12 Pull-Ups'],
      },
      {
        key: 'wod_hope',
        label: 'Hope',
        target: '3 rounds, 150 points',
        unit: 'pts',
        movements: [
          '1 Minute at Each Station:',
          'Burpees',
          'Power Snatches (75 lb)',
          'Box Jumps (24" box)',
          'Thrusters (75 lb)',
          'Chest-to-Bar Pull-Ups',
        ],
      },
      {
        key: 'wod_isabel',
        label: 'Isabel',
        target: 'For time, under 16 minutes',
        movements: ['30 Snatches (135/95 lb)'],
      },
      {
        key: 'wod_jackie',
        label: 'Jackie',
        target: 'For time, under 18 minutes',
        movements: ['1,000m Row', '50 Thrusters (45/35 lb)', '30 Pull-Ups'],
      },
      {
        key: 'wod_karen',
        label: 'Karen',
        target: 'For time, under 15 minutes',
        movements: ['150 Wall Ball Shots (20/14 lb)'],
      },
      {
        key: 'wod_kelly',
        label: 'Kelly',
        target: '5 rounds for time, under 50 minutes',
        movements: [
          '400m Run',
          '30 Box Jumps (24/20 in)',
          '30 Wall Ball Shots (20/14 lb)',
        ],
      },
      {
        key: 'wod_linda',
        label: 'Linda',
        target: 'For time, under 30 minutes',
        movements: [
          '10-9-8-7-6-5-4-3-2-1 Reps:',
          'Deadlifts (1.5x body weight)',
          'Bench Press (body weight)',
          'Cleans (0.75x body weight)',
        ],
      },
      {
        key: 'wod_lynne',
        label: 'Lynne',
        target: '5 rounds, max reps (under 20 minutes)',
        unit: 'reps',
        movements: ['Bench Press (body weight)', 'Pull-Ups'],
      },
      {
        key: 'wod_maggie',
        label: 'Maggie',
        target: '5 rounds for time, under 60 minutes',
        movements: [
          '20 Handstand Push-Ups',
          '40 Pull-Ups',
          '60 Pistols (alternating legs)',
        ],
      },
      {
        key: 'wod_marguerita',
        label: 'Marguerita',
        target: '50 reps for time, under 25 minutes',
        movements: ['Burpee', 'Push-Up', 'Jumping Jack', 'Sit-Up', 'Handstand'],
      },
      {
        key: 'wod_mary',
        label: 'Mary',
        target: '5 rounds (AMRAP in 20 minutes)',
        unit: 'rounds',
        movements: [
          'AMRAP in 20 Minutes:',
          '5 Handstand Push-Ups',
          '10 Pistols (alternating legs)',
          '15 Pull-Ups',
        ],
      },
      {
        key: 'wod_megan',
        label: 'Megan',
        target: 'For time, under 8 minutes',
        movements: ['21-15-9 Burpees', '21-15-9 Kettlebell Swings (53/35 lb)', '21-15-9 Double-Unders'],
      },
      {
        key: 'wod_nancy',
        label: 'Nancy',
        target: '5 rounds for time, under 22 minutes',
        movements: ['400m Run', '15 Overhead Squats (95/65 lb)'],
      },
      {
        key: 'wod_nicole',
        label: 'Nicole',
        target: '55 reps (AMRAP in 20 minutes)',
        unit: 'reps',
        movements: ['AMRAP in 20 Minutes:', '400m Run', 'Max Reps Pull-Ups'],
      },
      {
        key: 'wod_murph',
        label: 'Murph',
        target: 'For time, with a 20/14 lb vest',
        movements: [
          '1 Mile Run',
          '100 Pull-Ups',
          '200 Push-Ups',
          '300 Air Squats',
          '1 Mile Run',
        ],
      },
      {
        key: 'wod_dt',
        label: 'DT',
        target: '5 rounds for time, under 15 minutes',
        movements: [
          '12 Deadlifts (155/105 lb)',
          '9 Hang Power Cleans (155/105 lb)',
          '6 Push Jerks (155/105 lb)',
        ],
      },
    ],
  },
];

export function formatMax(value, unit) {
  if (value === null || value === undefined || value === '') return '';
  if (unit === 'kg') return `${Number(value)} kg`;
  if (unit === 'lb') return `${Number(value)} lb`;
  if (unit === 'time') {
    const total = Math.round(Number(value));
    return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
  }
  if (unit === 'cal') return `${Number(value)} cal`;
  if (unit === 'rounds') return `${Number(value)} rounds`;
  if (unit === 'pts') return `${Number(value)} pts`;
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
  if (unit === 'reps' || unit === 'cal' || unit === 'rounds' || unit === 'pts') {
    if (!Number.isInteger(num)) return { error: 'Enter a whole number.' };
    return { value: num };
  }
  if (num > 1000) return { error: 'Value is too high.' };
  return { value: Math.round(num * 100) / 100 };
}