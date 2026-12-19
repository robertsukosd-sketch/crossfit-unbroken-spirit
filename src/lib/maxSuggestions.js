import { MAX_GROUPS } from './maxes';

const MOVEMENT_UNITS = {};
for (const group of MAX_GROUPS) {
  for (const item of group.items) MOVEMENT_UNITS[item.key] = item.unit || group.unit;
}

// Ordered roughly from most specific to least specific; ties are broken by longest match.
const MOVEMENT_PATTERNS = [
  { key: 'clean_jerk', regex: /\b(?:clean\s*(?:&|and)\s*jerks?|c\s*&\s*j|clean-jerks?)\b/gi },
  { key: 'clean_jerk', regex: /\bCJ\b/g },
  { key: 'power_clean', regex: /\bpower[\s-]?cleans?\b/gi },
  { key: 'power_snatch', regex: /\bpower[\s-]?snatch(?:es)?\b/gi },
  { key: 'strict_hspu', regex: /\bstrict\s+(?:hand\s*stand|handstand)\s+push[\s-]?ups?\b/gi },
  { key: 'strict_hspu', regex: /\b(?:strict\s*hspu|SHSPU)\b/gi },
  { key: 'hspu', regex: /\b(?:kipping\s+)?(?:hand\s*stand|handstand)\s+push[\s-]?ups?\b/gi },
  { key: 'hspu', regex: /\b(?:kipping\s*)?HSPU\b/gi },
  { key: 'bar_muscle_ups', regex: /\bbar\s+muscle[\s-]?ups?\b/gi },
  { key: 'bar_muscle_ups', regex: /\b(?:bar\s*MU|BMU)\b/g },
  { key: 'ring_muscle_ups', regex: /\bring\s+muscle[\s-]?ups?\b/gi },
  { key: 'ring_muscle_ups', regex: /\b(?:ring\s*MU|RMU)\b/g },
  { key: 'ttb', regex: /\btoes[\s-]?to[\s-]?bar\b/gi },
  { key: 'ttb', regex: /\b(?:TTB|T2B)\b/g },
  { key: 'c2b', regex: /\bchest[\s-]?to[\s-]?bar\b/gi },
  { key: 'c2b', regex: /\bC2B\b/g },
  { key: 'pull_ups', regex: /\bpull[\s-]?ups?\b/gi },
  { key: 'pull_ups', regex: /\bPU\b/g },
  { key: 'row_500', regex: /\b500\s*m?\s*row\b/gi },
  { key: 'row_500', regex: /\brow\s*(?:500\s*m?)\b/gi },
  { key: 'row_2k', regex: /\b(?:2k|2000\s*m?)\s*row\b/gi },
  { key: 'row_2k', regex: /\brow\s*(?:2k|2000\s*m?)\b/gi },
  { key: 'row_5k', regex: /\b(?:5k|5000\s*m?)\s*row\b/gi },
  { key: 'row_5k', regex: /\brow\s*(?:5k|5000\s*m?)\b/gi },
  { key: 'run_400', regex: /\b400\s*m?\s*run\b/gi },
  { key: 'run_400', regex: /\brun\s*(?:400\s*m?)\b/gi },
  { key: 'run_2k', regex: /\b(?:2k|2000\s*m?)\s*run\b/gi },
  { key: 'run_2k', regex: /\brun\s*(?:2k|2000\s*m?)\b/gi },
  { key: 'run_5k', regex: /\b(?:5k|5000\s*m?)\s*run\b/gi },
  { key: 'run_5k', regex: /\brun\s*(?:5k|5000\s*m?)\b/gi },
  { key: 'run_5k', regex: /\b5k\b/gi },
  { key: 'bike_cal_1min', regex: /\b(?:echo\s*)?bike(?:\s*erg)?\b/gi },
  { key: 'back_squat', regex: /\bback\s+squats?\b/gi },
  { key: 'back_squat', regex: /\bBS\b/g },
  { key: 'front_squat', regex: /\bfront\s+squats?\b/gi },
  { key: 'front_squat', regex: /\bFS\b/g },
  { key: 'overhead_squat', regex: /\boverhead\s+squats?\b/gi },
  { key: 'overhead_squat', regex: /\bOHS\b/g },
  { key: 'thruster', regex: /\bthrusters?\b/gi },
  { key: 'bench_press', regex: /\bbench\s+press(?:es)?\b/gi },
  { key: 'deadlift', regex: /\bdeadlifts?\b/gi },
  { key: 'deadlift', regex: /\bDL\b/g },
  { key: 'strict_press', regex: /\b(?:strict|shoulder|overhead)\s+press(?:es)?\b/gi },
  { key: 'strict_press', regex: /\b(?:SP|OHP)\b/g },
  { key: 'push_press', regex: /\bpush\s+press(?:es)?\b/gi },
  { key: 'push_press', regex: /\bPP\b/g },
  { key: 'push_jerk', regex: /\bpush\s+jerks?\b/gi },
  { key: 'push_jerk', regex: /\bPJ\b/g },
  { key: 'clean', regex: /\bsquat\s+cleans?\b/gi },
  { key: 'clean', regex: /\bcleans?\b/gi },
  { key: 'snatch', regex: /\bsquat\s+snatch(?:es)?\b/gi },
  { key: 'snatch', regex: /\bsnatch(?:es)?\b/gi },
];

const PCT_REGEX =
  /(\d{1,3}(?:[.,]\d+)?)(?:\s*(?:[-–—]|to)\s*(\d{1,3}(?:[.,]\d+)?))?\s*%/gi;

// Percentages on dumbbell / kettlebell work are not derived from barbell maxes.
const NON_BARBELL_REGEX = /\b(?:dbs?|dumbbells?|kettlebells?|kbs?)\b/i;

function bestMatch(text) {
  if (!text) return null;
  let best = null;
  for (const pattern of MOVEMENT_PATTERNS) {
    pattern.regex.lastIndex = 0;
    let match;
    while ((match = pattern.regex.exec(text)) !== null) {
      const start = match.index;
      const end = start + match[0].length;
      if (!best || end > best.end || (end === best.end && start < best.start)) {
        best = { key: pattern.key, start, end };
      }
      if (match[0].length === 0) pattern.regex.lastIndex += 1;
    }
  }
  return best;
}

function findMovement(line, start, end, sectionTitle, previousLine) {
  const before = bestMatch(line.slice(0, start));
  if (before) return before.key;
  const after = bestMatch(line.slice(end));
  if (after) return after.key;
  const title = bestMatch(sectionTitle);
  if (title) return title.key;
  const previous = bestMatch(previousLine);
  return previous ? previous.key : null;
}

function formatValue(value, unit) {
  if (unit === 'kg') {
    const rounded = Math.round(value * 2) / 2;
    return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
  }
  if (unit === 'time') {
    const total = Math.round(value);
    return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
  }
  return String(Math.max(1, Math.floor(value)));
}

function unitSuffix(unit) {
  if (unit === 'kg') return ' kg';
  if (unit === 'lb') return ' lb';
  if (unit === 'reps') return ' reps';
  if (unit === 'cal') return ' cal';
  if (unit === 'rounds') return ' rounds';
  if (unit === 'pts') return ' pts';
  return '';
}

/**
 * Splits section content into segments; percentage tokens get a computed
 * suggestion (weight / time / reps) based on the member's maxes.
 * Returns [{ text, suggestion }]
 */
export function annotatePercentages(content, sectionTitle, maxes) {
  if (!content) return [];
  if (!maxes || Object.keys(maxes).length === 0) return [{ text: content }];

  const out = [];
  const lines = content.split('\n');
  let previousLine = '';

  lines.forEach((line, lineIndex) => {
    if (lineIndex > 0) out.push({ text: '\n' });
    const skipLine = NON_BARBELL_REGEX.test(line);
    let cursor = 0;
    PCT_REGEX.lastIndex = 0;
    let match;
    while (!skipLine && (match = PCT_REGEX.exec(line)) !== null) {
      const start = match.index;
      const end = start + match[0].length;
      const key = findMovement(line, start, end, sectionTitle, previousLine);
      const max = key ? maxes[key] : undefined;
      if (!key || !max) continue;

      const low = parseFloat(match[1].replace(',', '.'));
      const high = match[2] ? parseFloat(match[2].replace(',', '.')) : null;
      if (!Number.isFinite(low) || low <= 0 || low > 200) continue;
      if (high !== null && (!Number.isFinite(high) || high <= 0 || high > 200)) continue;

      const unit = MOVEMENT_UNITS[key];
      const suffix = unitSuffix(unit);
      const text =
        high !== null
          ? `${formatValue((max * low) / 100, unit)}-${formatValue((max * high) / 100, unit)}${suffix}`
          : `${formatValue((max * low) / 100, unit)}${suffix}`;

      out.push({ text: line.slice(cursor, end) });
      out.push({ text: ` (${text})`, suggestion: true });
      cursor = end;
    }
    out.push({ text: line.slice(cursor) });
    if (line.trim()) previousLine = line;
  });

  return out;
}