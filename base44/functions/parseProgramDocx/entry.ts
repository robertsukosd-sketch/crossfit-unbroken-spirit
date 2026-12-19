import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { unzipSync, strFromU8 } from 'npm:fflate@0.8.2';

const MAX_SECTIONS = 80;
const MAX_CONTENT_CHARS = 12000;
const YT_REGEX =
  /https?:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?[^\s]*v=[^\s&]+[^\s]*|shorts\/[^\s]+|live\/[^\s]+|embed\/[^\s]+)|youtu\.be\/[^\s]+)/gi;

function decodeXml(value) {
  return value
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');
}

const JARGON_ACRONYMS = new Set([
  'TTB', 'T2B', 'C2B', 'CJ', 'DB', 'KB', 'BB', 'DU', 'SU', 'HSPU', 'GHD', 'SDHP', 'SDLHP',
  'OHS', 'OHP', 'OH', 'FS', 'BS', 'DL', 'PC', 'PS', 'SN', 'CL', 'HPC', 'HPS', 'HC',
  'WB', 'WBS', 'WBU', 'K2E', 'KTE', 'TGU', 'EMOM', 'AMRAP', 'RFT', 'RX', 'RXD',
  'PU', 'PP', 'PJ', 'SP', 'BP', 'MP', 'S2OH', 'S2O', 'STO', 'KBS', 'AKBS',
  'MU', 'BMU', 'RMU', 'HS', 'HSW', 'HSWP', 'SB', 'MB', 'RDL', 'BJO', 'BJ', 'BU',
  'TG', 'G2OH', 'VUP', 'JR', 'CAL', 'C1', 'C2', 'C3', 'SKIERG',
]);

function isGenericDayLabel(text) {
  return /^(?:day|ziua)\s*\d+\s*[:.\-–—]?$/i.test(text.trim());
}

function isJargonLine(text) {
  const tokens = text.trim().split(/\s+/);
  if (!tokens.length) return false;
  const first = tokens[0].toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!JARGON_ACRONYMS.has(first)) return false;
  if (tokens.length === 1) return true;
  return /\d/.test(text);
}

function isCapsHeading(item) {
  const text = item.text.trim();
  if (text.length < 2 || text.length > 80) return false;
  if (item.isList) return false;
  if (/^\d/.test(text)) return false;
  if (isJargonLine(text)) return false;
  const letters = text.replace(/[^A-Za-zĂÂÎȘȚăâîșț]/g, '');
  if (!letters) return false;
  return letters === letters.toUpperCase();
}

function parseDocumentXml(xml) {
  const items = [];
  const paragraphs = xml.match(/<w:p[ >][\s\S]*?<\/w:p>/g) || [];

  for (const paragraph of paragraphs) {
    const styleMatch = paragraph.match(/<w:pStyle[^>]*w:val="([^"]+)"/);
    const style = styleMatch ? styleMatch[1] : '';
    const isList = /<w:numPr[ >/]/.test(paragraph);

    let text = '';
    const tokenRegex = /<w:t[^>]*>([\s\S]*?)<\/w:t>|<w:br\s*\/>|<w:tab\s*\/>/g;
    let token;
    while ((token = tokenRegex.exec(paragraph)) !== null) {
      if (token[0].startsWith('<w:br') || token[0].startsWith('<w:tab')) text += '\n';
      else text += decodeXml(token[1] || '');
    }
    text = text.replace(/\u00a0/g, ' ').trim();
    if (!text) continue;
    if (isGenericDayLabel(text)) continue;

    const isTitle = /^title$/i.test(style);
    items.push({
      text,
      isTitle,
      isList,
    });
  }

  return items;
}

function buildSections(items) {
  let title = '';
  let start = 0;
  if (items.length > 0 && items[0].isTitle) {
    title = items[0].text;
    start = 1;
  }

  const sections = [];
  let current = null;
  const introLines = [];

  for (const item of items.slice(start)) {
    if (isCapsHeading(item)) {
      current = { title: item.text.replace(/:\s*$/, ''), lines: [] };
      sections.push(current);
    } else if (current) {
      current.lines.push((item.isList ? '- ' : '') + item.text);
    } else {
      introLines.push((item.isList ? '- ' : '') + item.text);
    }
  }

  if (introLines.length) {
    if (!title && introLines.length === 1 && introLines[0].length <= 80 && sections.length > 0) {
      title = introLines[0];
    } else if (sections.length === 0) {
      sections.push({ title: 'Antrenament', lines: introLines });
    } else {
      sections.unshift({ title: 'General', lines: introLines });
    }
  }

  return { title, sections };
}

function extractLinks(lines) {
  const urls = [];
  const keptLines = [];
  for (const line of lines) {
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
      // Read only the document body, and only when it is not an oversized entry.
      zip = unzipSync(new Uint8Array(buffer), {
        filter: (file) =>
          file.name === 'word/document.xml' && file.originalSize <= 3 * 1024 * 1024,
      });
    } catch {
      return Response.json({ error: 'Fișierul nu este un document Word (.docx) valid' }, { status: 400 });
    }
    const documentFile = zip['word/document.xml'];
    if (!documentFile) {
      return Response.json({ error: 'Fișierul nu este un document Word (.docx) valid' }, { status: 400 });
    }

    const xml = strFromU8(documentFile);
    const items = parseDocumentXml(xml);
    const { title, sections } = buildSections(items);

    const result = sections
      .slice(0, MAX_SECTIONS)
      .map((section) => {
        const { content, youtube_links } = extractLinks(section.lines);
        return { title: section.title, content, youtube_links };
      })
      .filter((section) => section.title || section.content || section.youtube_links.length);

    return Response.json({ title, sections: result });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}