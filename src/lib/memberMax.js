import { base44 } from '@/api/base44Client';

/** Loads a member's max records, keyed by movement. */
export async function fetchMemberMaxRecords(userId) {
  if (!userId) return {};
  const page = await base44.entities.MemberMax.filter(
    { created_by_id: userId },
    { limit: 100 }
  );
  const map = {};
  for (const record of page.items || []) map[record.movement] = record;
  return map;
}

/** Converts max records into a movement -> value map used for % hints. */
export function maxValues(records) {
  const map = {};
  for (const [movement, record] of Object.entries(records || {})) {
    if (record && record.value !== undefined) map[movement] = record.value;
  }
  return map;
}