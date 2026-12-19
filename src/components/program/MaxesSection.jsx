import React, { useEffect, useState } from 'react';
import { Trophy, Plus, Check, X } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { MAX_GROUPS, formatMax, formatMaxInput, parseGroupInput } from '@/lib/maxes';

const buildPlaceholder = (group) => {
  const examples = group.items.slice(0, 2).map((item) => {
    const sample = group.unit === 'time' ? '7:30' : group.unit === 'reps' ? '15' : '120';
    return `${item.label} ${sample}`;
  });
  return examples.join('\n');
};

export default function MaxesSection({ user, onSaved }) {
  const [records, setRecords] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editingGroup, setEditingGroup] = useState(null);
  const [draft, setDraft] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [activeGroup, setActiveGroup] = useState(MAX_GROUPS[0].id);

  const activeGroupDef = MAX_GROUPS.find((g) => g.id === activeGroup) || MAX_GROUPS[0];

  const switchGroup = (id) => {
    setActiveGroup(id);
    setEditingGroup(null);
    setFormError('');
  };

  const load = async () => {
    const page = await base44.entities.MemberMax.filter(
      { created_by_id: user.id },
      { limit: 100 }
    );
    const map = {};
    for (const record of page.items || []) map[record.movement] = record;
    setRecords(map);
  };

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        await load();
      } catch (e) {
        if (active) setError(e.message || 'Nu am putut încărca maximalele.');
      }
      if (active) setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [user.id]);

  const startEdit = (group) => {
    const lines = group.items
      .filter((item) => records[item.key])
      .map((item) => `${item.label} ${formatMaxInput(records[item.key].value, group.unit)}`);
    setEditingGroup(group.id);
    setDraft(lines.join('\n'));
    setFormError('');
  };

  const save = async (group) => {
    const parsed = parseGroupInput(draft, group);
    if (parsed.errors.length) {
      setFormError(`Nu am putut citi: ${parsed.errors.join(' | ')}`);
      return;
    }
    setSaving(true);
    setFormError('');
    try {
      const entriesByKey = new Map(parsed.entries.map((entry) => [entry.key, entry.value]));
      for (const entry of parsed.entries) {
        const existing = records[entry.key];
        if (existing) {
          if (existing.value !== entry.value) {
            await base44.entities.MemberMax.update(existing.id, { value: entry.value });
          }
        } else {
          await base44.entities.MemberMax.create({
            user_id: user.id,
            user_name: user.full_name || user.email || '',
            movement: entry.key,
            value: entry.value,
          });
        }
      }
      for (const item of group.items) {
        const existing = records[item.key];
        if (existing && !entriesByKey.has(item.key)) {
          await base44.entities.MemberMax.delete(existing.id);
        }
      }
      await load();
      if (onSaved) await onSaved();
      setEditingGroup(null);
    } catch (e) {
      setFormError(e.message || 'Nu am putut salva.');
    }
    setSaving(false);
  };

  return (
    <section className="mt-10 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <Trophy className="mt-0.5 h-6 w-6 flex-shrink-0 text-sky-400" />
        <div>
          <h2 className="text-xl font-black sm:text-2xl">Maximalele mele</h2>
          <p className="mt-1 text-sm text-gray-400">
            1RM, timpi și repetări maxime. Vizibile doar pentru tine și administratori.
          </p>
        </div>
      </div>

      {loading && <p className="mt-4 text-sm text-gray-400">Se încarcă...</p>}
      {error && <p className="mt-4 text-sm text-red-400">{error}</p>}

      {!loading && !error && (
        <div className="mt-5">
          <div role="tablist" className="grid grid-cols-3 gap-2">
            {MAX_GROUPS.map((group) => (
              <button
                key={group.id}
                type="button"
                role="tab"
                aria-selected={activeGroup === group.id}
                onClick={() => switchGroup(group.id)}
                className={`min-w-0 whitespace-nowrap rounded-full px-2 py-1.5 text-center text-xs font-bold transition sm:text-sm ${
                  activeGroup === group.id
                    ? 'bg-blue-600 text-white'
                    : 'border border-zinc-700 text-gray-300 hover:border-blue-500 hover:text-sky-300'
                }`}
              >
                {group.tab}
              </button>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-bold uppercase tracking-wide text-sky-300">
              {activeGroupDef.title}
            </p>
            {editingGroup !== activeGroupDef.id && (
              <button
                type="button"
                onClick={() => startEdit(activeGroupDef)}
                className="inline-flex items-center gap-1.5 rounded-full bg-blue-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-blue-500"
              >
                <Plus className="h-3.5 w-3.5" />
                Adaugă rezultat
              </button>
            )}
          </div>

          {editingGroup === activeGroupDef.id && (
            <div className="mt-3 rounded-xl border border-zinc-700 bg-black/40 p-3">
              <textarea
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                autoFocus
                rows={Math.max(3, activeGroupDef.items.length)}
                placeholder={buildPlaceholder(activeGroupDef)}
                className="w-full resize-y rounded-lg border border-zinc-700 bg-black px-3 py-2 text-sm text-white placeholder:text-gray-600 focus:border-blue-500 focus:outline-none"
              />
              <p className="mt-2 text-xs text-gray-400">
                Câte un rezultat pe linie: Mișcare valoare
                {activeGroupDef.unit === 'time' ? ' (mm:ss)' : ''}. Liniile goale nu se salvează.
              </p>
              <div className="mt-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => save(activeGroupDef)}
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded-full bg-blue-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-blue-500 disabled:opacity-50"
                >
                  <Check className="h-4 w-4" />
                  {saving ? 'Se salvează...' : 'Salvează'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingGroup(null);
                    setFormError('');
                  }}
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 px-3.5 py-1.5 text-xs font-bold text-gray-300 hover:border-zinc-500"
                >
                  <X className="h-4 w-4" />
                  Renunță
                </button>
              </div>
            </div>
          )}

          <div className="mt-2 divide-y divide-zinc-800">
            {activeGroupDef.items.map((item) => {
              const existing = records[item.key];
              return (
                <div
                  key={item.key}
                  className="flex items-center justify-between gap-2 py-2.5"
                >
                  <span className="text-sm text-gray-200">{item.label}</span>
                  <span
                    className={`text-sm font-bold ${existing ? 'text-white' : 'text-gray-500'}`}
                  >
                    {existing ? formatMax(existing.value, activeGroupDef.unit) : '—'}
                  </span>
                </div>
              );
            })}
          </div>

          {formError && <p className="mt-3 text-sm text-red-400">{formError}</p>}
        </div>
      )}
    </section>
  );
}