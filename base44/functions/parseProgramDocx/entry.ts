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

function looksLikeHeading(text) {
  const t = text.trim();
  if (t.length < 2 || t.length > 60) return false;
  if (/[.!?]$/.test(t)) return false;
  if (!/[A-Za-zĂÂÎȘȚăâîșț]/.test(t)) return false;
  const upper = t === t.toUpperCase();
  return upper || /:$/.test(t);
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

    const headingMatch = style.match(/^(?:heading|titlu)\s*(\d*)$/i);
    const isTitle = /^title$/i.test(style);
    items.push({
      text,
      isHeading: Boolean(headingMatch) || isTitle,
      isTitle,
      isList,
    });
  }

  return items;
}

function buildSections(items) {
  const hasStyledHeadings = items.some((item) => item.isHeading);
  if (!hasStyledHeadings) {
    for (const item of items) {
      if (looksLikeHeading(item.text)) item.isHeading = true;
    }
  }

  let title = '';
  let start = 0;
  if (items.length > 0 && items[0].isHeading) {
    const laterHeadings = items.slice(1).some((item) => item.isHeading);
    if (items[0].isTitle || laterHeadings) {
      title = items[0].text;
      start = 1;
    }
  }

  const sections = [];
  let current = null;
  const introLines = [];

  for (const item of items.slice(start)) {
    if (item.isHeading) {
      current = { title: item.text.replace(/:\s*$/, ''), lines: [] };
      sections.push(current);
    } else if (current) {
      current.lines.push((item.isList ? '- ' : '') + item.text);
    } else {
      introLines.push((item.isList ? '- ' : '') + item.text);
    }
  }

  if (introLines.length) {
    if (sections.length === 0) sections.push({ title: 'Antrenament', lines: introLines });
    else sections.unshift({ title: 'General', lines: introLines });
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

    let zip;
    try {
      zip = unzipSync(new Uint8Array(buffer));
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