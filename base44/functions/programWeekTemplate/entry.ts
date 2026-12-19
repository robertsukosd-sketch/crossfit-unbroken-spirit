import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { zipSync, strToU8 } from 'npm:fflate@0.8.2';
import { DAY_NAMES, addDaysIso, escapeXml, isoFromParts, roDayLabel } from '../../shared/programXlsx.ts';

const STYLES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<fonts count="2">
<font><sz val="11"/><name val="Calibri"/></font>
<font><b/><sz val="11"/><name val="Calibri"/></font>
</fonts>
<fills count="3">
<fill><patternFill patternType="none"/></fill>
<fill><patternFill patternType="gray125"/></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FFDBEAFE"/><bgColor indexed="64"/></patternFill></fill>
</fills>
<borders count="2">
<border><left/><right/><top/><bottom/><diagonal/></border>
<border><left style="thin"><color rgb="FF94A3B8"/></left><right style="thin"><color rgb="FF94A3B8"/></right><top style="thin"><color rgb="FF94A3B8"/></top><bottom style="thin"><color rgb="FF94A3B8"/></bottom><diagonal/></border>
</borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="5">
<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>
<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"><alignment vertical="center"/></xf>
<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>
</cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`;

const INSTRUCTIONS = [
  'Cum completezi șablonul',
  '1. Fiecare foaie de zi (Luni ... Duminică) devine o zi din programare.',
  '2. În celula A1 scrie data zilei, de ex. 21.12.2026 sau „Luni, 21.12.2026”.',
  '3. Rândul 3 are antetul: coloana A = Secțiune, coloana B = Conținut.',
  '4. De sub antet, fiecare rând este o secțiune: titlul în coloana A, conținutul în coloana B.',
  '5. Pentru mai multe rânduri în aceeași celulă, folosește Alt+Enter.',
  '6. Adaugă sau șterge câte rânduri ai nevoie: o zi poate avea mai multe sau mai puține secțiuni.',
  '7. Poți adăuga foi noi pentru zile suplimentare sau șterge foile zilelor fără program.',
  '8. La import, zilele care există deja pentru data respectivă sunt înlocuite cu cele din fișier.',
];

function inlineCell(ref, style, text) {
  return `<c r="${ref}" t="inlineStr" s="${style}"><is><t xml:space="preserve">${escapeXml(text)}</t></is></c>`;
}

function daySheetXml(label) {
  const emptyRows = [4, 5, 6, 7]
    .map((r) => `<row r="${r}"><c r="A${r}" s="2"/><c r="B${r}" s="2"/></row>`)
    .join('');
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<sheetViews><sheetView workbookViewId="0"/></sheetViews>
<cols><col min="1" max="1" width="34" customWidth="1"/><col min="2" max="2" width="90" customWidth="1"/></cols>
<sheetData>
<row r="1">${inlineCell('A1', 3, label)}</row>
<row r="3">${inlineCell('A3', 1, 'Secțiune')}${inlineCell('B3', 1, 'Conținut')}</row>
${emptyRows}
</sheetData>
</worksheet>`;
}

function instructionsSheetXml() {
  const rows = INSTRUCTIONS.map((line, index) => {
    const r = index + 1;
    const style = index === 0 ? 3 : 4;
    return `<row r="${r}">${inlineCell(`A${r}`, style, line)}</row>`;
  }).join('');
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<sheetViews><sheetView workbookViewId="0"/></sheetViews>
<cols><col min="1" max="1" width="110" customWidth="1"/></cols>
<sheetData>${rows}</sheetData>
</worksheet>`;
}

function bytesToBase64(bytes) {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function defaultWeekStart() {
  const now = new Date();
  const offset = (now.getUTCDay() + 6) % 7;
  const dt = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - offset));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`;
}

function validStartDate(value) {
  const match = typeof value === 'string' && value.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return '';
  return isoFromParts(match[1], match[2], match[3]);
}

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const body = await req.json().catch(() => ({}));
    const start = validStartDate(body.start_date) || defaultWeekStart();

    const sheetNames = [...DAY_NAMES, 'Instrucțiuni'];
    const sheetXmls = [
      ...DAY_NAMES.map((name, index) => daySheetXml(roDayLabel(addDaysIso(start, index)))),
      instructionsSheetXml(),
    ];

    const workbook = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<sheets>${sheetNames.map((name, index) => `<sheet name="${escapeXml(name)}" sheetId="${index + 1}" r:id="rId${index + 1}"/>`).join('')}</sheets>
</workbook>`;

    const workbookRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
${sheetNames.map((_, index) => `<Relationship Id="rId${index + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${index + 1}.xml"/>`).join('')}
<Relationship Id="rId${sheetNames.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

    const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
<Default Extension="xml" ContentType="application/xml"/>
<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
${sheetNames.map((_, index) => `<Override PartName="/xl/worksheets/sheet${index + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}
</Types>`;

    const rootRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;

    const files = {
      '[Content_Types].xml': strToU8(contentTypes),
      '_rels/.rels': strToU8(rootRels),
      'xl/workbook.xml': strToU8(workbook),
      'xl/_rels/workbook.xml.rels': strToU8(workbookRels),
      'xl/styles.xml': strToU8(STYLES),
    };
    sheetXmls.forEach((xml, index) => {
      files[`xl/worksheets/sheet${index + 1}.xml`] = strToU8(xml);
    });

    const zipped = zipSync(files, { level: 6 });
    const filename = `sablon-programare-${start.split('-').reverse().join('.')}.xlsx`;
    return Response.json({ filename, base64: bytesToBase64(zipped) });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}