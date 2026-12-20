/**
 * Reference records for the erg machines used in the program.
 * Concept 2 holds official world records for the RowErg and SkiErg
 * (fastest across all ages, men / women). Concept 2 publishes no official
 * records for the BikeErg, so the fastest verified Logbook times are shown.
 * The Echo Bike is a Rogue machine and has no published records.
 */
export const ERG_MACHINES = {
  row: {
    name: 'Concept 2 RowErg',
    main: 2000,
    kind: 'WR',
    records: {
      500: { M: '1:09.8', F: '1:24.5' },
      1000: { M: '2:38.0', F: '3:04.9' },
      2000: { M: '5:33.4', F: '6:21.1' },
      5000: { M: '14:53.9' },
    },
  },
  ski: {
    name: 'Concept 2 SkiErg',
    main: 2000,
    kind: 'WR',
    records: {
      500: { M: '1:13.6', F: '1:32.5' },
      1000: { M: '2:40.6', F: '3:18.5' },
      2000: { M: '5:57.3', F: '6:58.9' },
    },
  },
  bike: {
    name: 'Concept 2 BikeErg',
    main: 1000,
    kind: 'best',
    records: {
      1000: { ALL: '1:16.9' },
      4000: { ALL: '5:48.6' },
    },
  },
};

const ROW_EXCLUDE = /\b(?:ring|dumbbell|db|kettlebell|kb|barbell|bb|renegade|upright|bent[\s-]?over|seal|meadows|t[\s-]?bar|inverted|single[\s-]?arm|goblet|plank)\s*$/i;

const MACHINE_PATTERNS = [
  { key: 'echo', regex: /\b(?:echo|assault|air)\s*bike\b/gi },
  { key: 'ski', regex: /\bski\s*erg\b|\bskierg\b|\bski\b/gi },
  { key: 'row', regex: /\brow(?:er|erg)?s?\b/gi },
  { key: 'bike', regex: /\bbike\s*erg\b|\bbikeerg\b|\bbike\b/gi },
];

function detectMachine(line) {
  let best = null;
  for (const pattern of MACHINE_PATTERNS) {
    pattern.regex.lastIndex = 0;
    let match;
    while ((match = pattern.regex.exec(line)) !== null) {
      if (pattern.key === 'row' && ROW_EXCLUDE.test(line.slice(0, match.index))) continue;
      if (!best || match.index < best.index) best = { key: pattern.key, index: match.index };
    }
  }
  return best ? best.key : null;
}

function findDistances(line) {
  const found = [];
  const kmRegex = /(\d+(?:[.,]\d+)?)\s*k\b/gi;
  let match;
  while ((match = kmRegex.exec(line)) !== null) {
    found.push(Math.round(parseFloat(match[1].replace(',', '.')) * 1000));
  }
  const mRegex = /(\d{3,5})\s*m\b/gi;
  while ((match = mRegex.exec(line)) !== null) {
    found.push(Number(match[1]));
  }
  return found;
}

const formatDistance = (meters) => (meters >= 1000 ? `${meters / 1000}k` : `${meters}m`);

function formatRecord(machine, distance) {
  const entry = machine.records[distance];
  if (!entry) return '';
  const times = entry.ALL
    ? entry.ALL
    : [entry.M && `M ${entry.M}`, entry.F && `F ${entry.F}`].filter(Boolean).join(' / ');
  return `${machine.name} · ${formatDistance(distance)} ${machine.kind} ${times}`;
}

/** Returns the displayed record reference for a program line, or null. */
export function ergReference(line) {
  if (!line) return null;
  const key = detectMachine(line);
  if (!key || !ERG_MACHINES[key]) return null;
  const machine = ERG_MACHINES[key];
  const distance = findDistances(line).find((d) => machine.records[d]);
  const text = formatRecord(machine, distance || machine.main);
  return text || null;
}