import { base44 } from '@/api/base44Client';

const normSection = (section) => ({
  title: (section?.title || '').trim(),
  content: section?.content || '',
});

/** Section indexes for results whose section was deleted are moved past this base. */
const DELETED_SECTION_BASE = 10000;

/**
 * Keeps member results attached to the right section after sections are
 * added, removed or reordered inside a program day. Results of a removed
 * section are kept and marked as belonging to a deleted section.
 */
export async function syncResultsAfterSectionsChange(dayId, prevSections, nextSections, inPlaceIndex = null) {
  const page = await base44.entities.ProgramResult.filter({ day_id: dayId }, { limit: 500 });
  const items = page.items || [];
  if (!items.length) return;

  const used = new Set();
  const mapping = new Map();
  // A section edited in place keeps its position, even when title or content changed.
  if (inPlaceIndex !== null && inPlaceIndex >= 0 && inPlaceIndex < nextSections.length) {
    used.add(inPlaceIndex);
    mapping.set(inPlaceIndex, inPlaceIndex);
  }
  prevSections.forEach((prev, index) => {
    if (mapping.has(index)) return;
    const p = normSection(prev);
    let target = nextSections.findIndex(
      (s, j) => !used.has(j) && normSection(s).title === p.title && normSection(s).content === p.content
    );
    if (target < 0) {
      target = nextSections.findIndex((s, j) => !used.has(j) && normSection(s).title === p.title);
    }
    if (target >= 0) {
      used.add(target);
      mapping.set(index, target);
    }
  });

  const updates = [];
  for (const record of items) {
    if (record.section_deleted) continue;
    const target = mapping.get(record.section_index);
    if (target === undefined) {
      const prev = prevSections[record.section_index];
      updates.push({
        id: record.id,
        section_index: DELETED_SECTION_BASE + record.section_index,
        section_title: normSection(prev).title || record.section_title || '',
        section_deleted: true,
      });
      continue;
    }
    const title = normSection(nextSections[target]).title;
    if (target !== record.section_index || title !== (record.section_title || '')) {
      updates.push({ id: record.id, section_index: target, section_title: title });
    }
  }
  if (updates.length) await base44.entities.ProgramResult.bulkUpdate(updates);
}