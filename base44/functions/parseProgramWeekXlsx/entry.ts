import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { unzipSync, strFromU8 } from 'npm:fflate@0.8.2';
import { MAX_CONTENT_CHARS, decodeXml, extractLinks, isoFromParts } from '../../shared/programXlsx.ts';

const MAX_SECTIONS = 80;
const MAX_SHEETS = 120;
const SKIP_SHEET = /^(instructiuni|informatii|info|ajutor)$/;
const SECTION_PREFIX = /^sec[tț]iune\s*[-–—:]\s*/i;

function attr(tag, name) {
  const match = tag.match(new RegExp(`${name}="([^"]*)"`));
  return match ? match[1] : '';
}

function normText(value) {
  return String(value || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
}

function colLettersToIndex(letters) {
  let n = 0;
  for (const ch of letters) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
}

function parseWorkbook(xml) {
  const sheets = [];
  const sheetRegex = /<sheet\b([^>]*)\/>/g;
  let match;
  while ((match = sheetRegex.exec(xml)) !== null) {
    sheets.push({ name: decodeXml(attr(match[1], 'name')), rid: attr(match[1], 'r:id') });
  }
  return sheets;
}

function parseRels(xml) {
  const map = {};
  const relRegex = /<Relationship\b([^>]*)\/>/g;
  let match;
  while ((match = relRegex.exec(xml)) !== null) {
    const id = attr(match[1], 'Id');
    const target = attr(match[1], 'Target');
    if (id && target) map[id] = target;
  }
  return map;
}

function parseSharedStrings(xml) {
  const items = [];
  const siRegex = /<si\b[^>]*>([\s\S]*?)<\/si>/g;
  let match;
  while ((match = siRegex.exec(xml)) !== null) {
    const inner = match[1].replace(/<rPh\b[\s\S]*?<\/rPh>/g, '');
    let text = '';
    const tRegex = /<t\b[^>]*>([\s\S]*?)<\/t>/g;
    let t;
    while ((t = tRegex.exec(inner)) !== null) text += decodeXml(t[1]);
    items.push(text.replace(/_x000D_/g, ''));
  }
  return items;
}

/** Reads columns A..(maxCols) of every row into a row-number -> {col: text} map. */
function parseSheetCells(xml, shared, maxCols = 1) {
  const rows = new Map();
  const rowRegex = /<row\b([^>]*)>([\s\S]*?)<\/row>/g;
  let rm;
  let autoRow = 0;
  while ((rm = rowRegex.exec(xml)) !== null) {
    const rowNum = parseInt(attr(rm[1], 'r'), 10) || autoRow + 1;
    autoRow = rowNum;
    const row = rows.get(rowNum) || {};
    const cellRegex = /<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g;
    let cm;
    let autoCol = -1;
    while ((cm = cellRegex.exec(rm[2])) !== null) {
      const cellAttrs = cm[1] || '';
      const ref = attr(cellAttrs, 'r');
      let col = autoCol + 1;
      const colMatch = ref.match(/^([A-Z]+)\d+$/);
      if (colMatch) col = colLettersToIndex(colMatch[1]);
      autoCol = col;
      if (col > maxCols) continue;
      const body = cm[2] || '';
      const type = attr(cellAttrs, 't');
      let text = '';
      if (type === 's') {
        const v = body.match(/<v\b[^>]*>([\s\S]*?)<\/v>/);
        const idx = v ? parseInt(v[1], 10) : -1;
        text = idx >= 0 && idx < shared.length ? shared[idx] : '';
      } else if (type === 'inlineStr') {
        const tRegex = /<t\b[^>]*>([\s\S]*?)<\/t>/g;
        let t;
        while ((t = tRegex.exec(body)) !== null) text += decodeXml(t[1]);
      } else {
        const v = body.match(/<v\b[^>]*>([\s\S]*?)<\/v>/);
        text = v ? decodeXml(v[1]) : '';
      }
      row[col] = text.replace(/_x000D_/g, '');
    }
    rows.set(rowNum, row);
  }
  return rows;
}

function dateFromText(text) {
  const value = String(text || '').trim();
  if (!value) return '';
  let match = value.match(/(\d{1,2})[.\/-](\d{1,2})[.\/-](\d{4})/);
  if (match) return isoFromParts(match[3], match[2], match[1]);
  match = value.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (match) return isoFromParts(match[1], match[2], match[3]);
  if (/^\d{5}(\.\d+)?$/.test(value)) {
    const serial = Math.round(Number(value));
    if (serial > 20000 && serial < 80000) {
      const dt = new Date(Date.UTC(1899, 11, 30) + serial * 86400000);
      return isoFromParts(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
    }
  }
  return '';
}

function weekdayFromSheetName(name) {
  const value = normText(name);
  if (/^lun/.test(value)) return 0;
  if (/^mar/.test(value)) return 1;
  if (/^mie/.test(value)) return 2;
  if (/^joi/.test(value)) return 3;
  if (/^vin/.test(value)) return 4;
  if (/^sam/.test(value)) return 5;
  if (/^dum/.test(value)) return 6;
  return null;
}

function weekdayFromDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7;
}

function buildDay(sheetName, cells) {
  const rowNums = [...cells.keys()].sort((a, b) => a - b);
  const hasContent = rowNums.some((num) => {
    const row = cells.get(num) || {};
    return String(row[0] || '').trim() || String(row[1] || '').trim();
  });
  const sheetWeekday = weekdayFromSheetName(sheetName);

  let date = '';
  let dateRow = 0;
  for (const num of rowNums.filter((n) => n <= 6)) {
    const row = cells.get(num) || {};
    date = dateFromText(row[0]) || dateFromText(row[1]);
    if (date) {
      dateRow = num;
      break;
    }
  }
  if (!date && sheetWeekday === null) {
    return { sheet: sheetName, date: '', weekday: null, sections: [], empty: !hasContent };
  }

  let headerRow = 0;
  for (const num of rowNums) {
    if (num <= dateRow) continue;
    const row = cells.get(num) || {};
    if (normText(row[0]).includes('sectiune') || normText(row[1]).includes('continut')) {
      headerRow = num;
      break;
    }
  }
  const startRow = headerRow || dateRow || 1;
  const sections = [];
  for (const num of rowNums) {
    if (num <= startRow) continue;
    if (sections.length >= MAX_SECTIONS) break;
    const row = cells.get(num) || {};
    const title = String(row[0] || '').replace(/\s+/g, ' ').trim();
    const content = String(row[1] || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();
    if (!title && !content) continue;
    if (normText(title) === 'sectiune' || (!title && normText(content) === 'continut')) continue;
    if (!title && sections.length) {
      const prev = sections[sections.length - 1];
      prev.content = `${prev.content}\n${content}`.trim().slice(0, MAX_CONTENT_CHARS);
      continue;
    }
    if (!title) continue;
    sections.push({ title, content: content.slice(0, MAX_CONTENT_CHARS) });
  }

  const result = sections
    .map((section) => {
      const { content, youtube_links } = extractLinks(section.content.split('\n'));
      return { title: section.title, content, youtube_links };
    })
    .filter((section) => section.title || section.content || section.youtube_links.length);
  const weekday = sheetWeekday !== null ? sheetWeekday : weekdayFromDate(date);
  return { sheet: sheetName, date, weekday, sections: result, empty: false };
}

function todayIso() {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Bucharest' }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

/** Weekly calendar layout: the first rows hold one date per day column. */
function findDateHeader(cells) {
  const rowNums = [...cells.keys()].sort((a, b) => a - b).filter((n) => n <= 4);
  for (const num of rowNums) {
    const row = cells.get(num) || {};
    const dates = {};
    for (const key of Object.keys(row)) {
      const iso = dateFromText(row[key]);
      if (iso) dates[Number(key)] = iso;
    }
    if (Object.keys(dates).length >= 2) return { row: num, dates };
  }
  return null;
}

/** Reads a weekly sheet where each column is a day and section rows are shared. */
function buildWeekDays(sheetName, cells) {
  const header = findDateHeader(cells);
  if (!header) return [];
  const cols = Object.keys(header.dates).map(Number).sort((a, b) => a - b);
  const rowNums = [...cells.keys()].sort((a, b) => a - b);

  const perCol = new Map(cols.map((col) => [col, []]));
  const currentSection = new Map(cols.map((col) => [col, null]));
  let currentTitle = '';

  for (const num of rowNums) {
    if (num <= header.row) continue;
    const row = cells.get(num) || {};
    const values = cols.map((col) =>
      String(row[col] || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim()
    );
    const filled = values.filter((value) => value);
    if (!filled.length) continue;
    const normalized = filled.map((value) => normText(value));
    const isHeader =
      normalized.every((value) => value === normalized[0]) && /^sectiune\b/.test(normalized[0]);
    if (isHeader) {
      const raw = filled[0];
      currentTitle = raw.replace(SECTION_PREFIX, '').trim() || raw;
      for (const col of cols) currentSection.set(col, null);
      continue;
    }
    if (!currentTitle) continue;
    cols.forEach((col, index) => {
      const content = values[index];
      if (!content) return;
      const list = perCol.get(col);
      let section = currentSection.get(col);
      if (section) {
        section.content = `${section.content}\n${content}`.trim().slice(0, MAX_CONTENT_CHARS);
      } else {
        if (list.length >= MAX_SECTIONS) return;
        section = { title: currentTitle, content: content.slice(0, MAX_CONTENT_CHARS) };
        list.push(section);
        currentSection.set(col, section);
      }
    });
  }

  const days = [];
  for (const col of cols) {
    const list = perCol.get(col);
    if (!list.length) continue;
    const sections = list
      .map((section) => {
        const { content, youtube_links } = extractLinks(section.content.split('\n'));
        return { title: section.title, content, youtube_links };
      })
      .filter((section) => section.title || section.content || section.youtube_links.length);
    if (!sections.length) continue;
    days.push({ sheet: sheetName, date: header.dates[col], weekday: null, sections, empty: false });
  }
  return days;
}

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const body = await req.json().catch(() => ({}));
    const fileUri = typeof body.file_uri === 'string' ? body.file_uri.trim() : '';
    if (!fileUri || fileUri.length > 500) {
      return Response.json({ error: 'file_uri is required' }, { status: 400 });
    }

    const signed = await base44.asServiceRole.integrations.Core.CreateFileSignedUrl({
      file_uri: fileUri,
      expires_in: 120,
    });
    if (!signed?.signed_url) {
      return Response.json({ error: 'Could not read uploaded file' }, { status: 400 });
    }

    const fileRes = await fetch(signed.signed_url, { signal: AbortSignal.timeout(15000) });
    if (!fileRes.ok) {
      return Response.json({ error: 'Could not download uploaded file' }, { status: 400 });
    }
    const buffer = await fileRes.arrayBuffer();
    if (buffer.byteLength > 8 * 1024 * 1024) {
      return Response.json({ error: 'Fișierul este prea mare (maxim 8 MB).' }, { status: 400 });
    }

    let zip;
    try {
      zip = unzipSync(new Uint8Array(buffer), {
        filter: (file) =>
          (file.name === 'xl/workbook.xml' ||
            file.name === 'xl/_rels/workbook.xml.rels' ||
            file.name === 'xl/sharedStrings.xml' ||
            /^xl\/worksheets\/sheet\d+\.xml$/.test(file.name)) &&
          file.originalSize <= 4 * 1024 * 1024,
      });
    } catch {
      return Response.json({ error: 'Fișierul nu este un document Excel (.xlsx) valid' }, { status: 400 });
    }
    const workbookFile = zip['xl/workbook.xml'];
    if (!workbookFile) {
      return Response.json({ error: 'Fișierul nu este un document Excel (.xlsx) valid' }, { status: 400 });
    }

    const sheets = parseWorkbook(strFromU8(workbookFile)).slice(0, MAX_SHEETS);
    const rels = parseRels(zip['xl/_rels/workbook.xml.rels'] ? strFromU8(zip['xl/_rels/workbook.xml.rels']) : '');
    const shared = zip['xl/sharedStrings.xml'] ? parseSharedStrings(strFromU8(zip['xl/sharedStrings.xml'])) : [];

    const readSheet = (sheet, maxCols) => {
      const target = rels[sheet.rid] || '';
      const path = target.startsWith('/') ? target.slice(1) : target.startsWith('xl/') ? target : `xl/${target}`;
      const file = zip[path];
      if (!file) return null;
      return parseSheetCells(strFromU8(file), shared, maxCols);
    };

    // Yearly weekly file: one sheet per week, one column per day (dates in the first rows).
    let matrixDetected = false;
    for (const sheet of sheets.slice(0, 5)) {
      if (SKIP_SHEET.test(normText(sheet.name))) continue;
      const cells = readSheet(sheet, 6);
      if (cells && findDateHeader(cells)) {
        matrixDetected = true;
        break;
      }
    }
    if (matrixDetected) {
      const today = todayIso();
      const matrixDays = [];
      const matrixWarnings = [];
      let skippedPast = 0;
      for (const sheet of sheets) {
        if (SKIP_SHEET.test(normText(sheet.name))) continue;
        const cells = readSheet(sheet, 6);
        if (!cells) {
          matrixWarnings.push(`Foaia „${sheet.name}” nu a putut fi citită.`);
          continue;
        }
        for (const day of buildWeekDays(sheet.name, cells)) {
          if (day.date < today) {
            skippedPast += 1;
            continue;
          }
          matrixDays.push(day);
        }
      }
      matrixDays.sort((a, b) => String(a.date).localeCompare(String(b.date)));
      if (skippedPast) {
        matrixWarnings.push(`${skippedPast} past days from the file were skipped.`);
      }
      return Response.json({ days: matrixDays, warnings: matrixWarnings, explicitDates: true });
    }

    const days = [];
    const warnings = [];
    for (const sheet of sheets) {
      if (SKIP_SHEET.test(normText(sheet.name))) continue;
      const target = rels[sheet.rid] || '';
      const path = target.startsWith('/') ? target.slice(1) : target.startsWith('xl/') ? target : `xl/${target}`;
      const file = zip[path];
      if (!file) {
        warnings.push(`Foaia „${sheet.name}” nu a putut fi citită.`);
        continue;
      }
      const day = buildDay(sheet.name, parseSheetCells(strFromU8(file), shared));
      if (day.weekday === null) {
        if (!day.empty) {
          warnings.push(`Foaia „${sheet.name}” nu are o zi sau o dată în celula A1 (ex. 21.12.2026) și a fost ignorată.`);
        }
        continue;
      }
      if (!day.sections.length) continue;
      const duplicate = days.find((existing) => existing.weekday === day.weekday);
      if (duplicate) {
        warnings.push(`Ziua din foaia „${sheet.name}” apare de mai multe ori; a fost păstrată foaia „${duplicate.sheet}”.`);
        continue;
      }
      days.push({ sheet: day.sheet, date: day.date, weekday: day.weekday, sections: day.sections });
    }

    days.sort((a, b) => a.weekday - b.weekday);
    return Response.json({ days, warnings });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}