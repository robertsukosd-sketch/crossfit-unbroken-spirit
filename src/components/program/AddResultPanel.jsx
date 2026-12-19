import React, { useState } from 'react';
import { Plus, Check, X } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { MAX_GROUPS, formatMaxInput, parseGroupInput } from '@/lib/maxes';

const buildDraft = (group, records) =>
  group.items
    .filter((item) => records[item.key])
    .map((item) => `${item.label} ${formatMaxInput(records[item.key].value, group.unit)}`)
    .join('\n');

const buildPlaceholder = (group) =>
  group.items
    .slice(0, 2)
    .map((item) => {
      const sample = group.unit === 'time' ? '7:30' : group.unit === 'reps' ? '15' : '120';
      return `${item.label} ${sample}`;
    })
    .join('\n');

/** "Adaugă rezultat" button + single editable field per part (Weight / Speed / Reps). */
export default function AddResultPanel({ onSaved }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [activeGroup, setActiveGroup] = useState(MAX_GROUPS[0].id);
  const [records, setRecords] = useState({});
  const [draft, setDraft] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const group = MAX_GROUPS.find((g) => g.id === activeGroup) || MAX_GROUPS[0];

  const loadRecords = async () => {
    const page = await base44.entities.MemberMax.filter(
      { created_by_id: user.id },
      { limit: 100 }
    );
    const map = {};
    for (const record of page.items || []) map[record.movement] = record;
    return map;
  };

  const openPanel = async () => {
    if (!user?.id) return;
    setError('');
    try {
      const map = await loadRecords();
      setRecords(map);
      setDraft(buildDraft(group, map));
      setOpen(true);
    } catch (e) {
      setError(e.message || 'Nu am putut încărca rezultatele.');
    }
  };

  const switchGroup = (id) => {
    const next = MAX_GROUPS.find((g) => g.id === id) || MAX_GROUPS[0];
    setActiveGroup(id);
    setDraft(buildDraft(next, records));
    setError('');
  };

  const save = async () => {
    const parsed = parseGroupInput(draft, group);
    if (parsed.errors.length) {
      setError(`Nu am putut citi: ${parsed.errors.join(' | ')}`);
      return;
    }
    setSaving(true);
    setError('');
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
      if (onSaved) await onSaved();
      setOpen(false);
    } catch (e) {
      setError(e.message || 'Nu am putut salva.');
    }
    setSaving(false);
  };

  if (!user?.id) return null;

  if (!open) {
    return (
      <div>
        <button
          type="button"
          onClick={openPanel}
          className="inline-flex items-center gap-1.5 rounded-full bg-blue-600 px-4 py-2 text-sm font-bold text-white transition hover:bg-blue-500"
        >
          <Plus className="h-4 w-4" />
          Adaugă rezultat
        </button>
        {error && <p className="mt-2 text-sm text-red-400">{error}</p>}
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-black sm:text-base">Adaugă rezultat</p>
        <button
          type="button"
          onClick={() => {
            setOpen(false);
            setError('');
          }}
          aria-label="Închide"
          className="rounded-full border border-zinc-700 p-1.5 text-gray-300 hover:border-zinc-500"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div role="tablist" className="mt-3 grid grid-cols-3 gap-2">
        {MAX_GROUPS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={activeGroup === item.id}
            onClick={() => switchGroup(item.id)}
            className={`min-w-0 whitespace-nowrap rounded-full px-2 py-1.5 text-center text-xs font-bold transition sm:text-sm ${
              activeGroup === item.id
                ? 'bg-blue-600 text-white'
                : 'border border-zinc-700 text-gray-300 hover:border-blue-500 hover:text-sky-300'
            }`}
          >
            {item.tab}
          </button>
        ))}
      </div>

      <p className="mt-3 text-xs font-bold uppercase tracking-wide text-sky-300">{group.title}</p>

      <textarea
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        rows={Math.max(3, group.items.length)}
        placeholder={buildPlaceholder(group)}
        className="mt-2 w-full resize-y rounded-lg border border-zinc-700 bg-black px-3 py-2 text-sm text-white placeholder:text-gray-600 focus:border-blue-500 focus:outline-none"
      />
      <p className="mt-2 text-xs text-gray-400">
        Câte un rezultat pe linie: Mișcare valoare
        {group.unit === 'time' ? ' (mm:ss)' : ''}. Liniile goale nu se salvează.
      </p>

      {error && <p className="mt-2 text-sm text-red-400">{error}</p>}

      <div className="mt-3 flex items-center gap-2">
        <button
          type="button"
          onClick={save}
          disabled={saving}
          className="inline-flex items-center gap-1.5 rounded-full bg-blue-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-blue-500 disabled:opacity-50"
        >
          <Check className="h-4 w-4" />
          {saving ? 'Se salvează...' : 'Salvează'}
        </button>
        <button
          type="button"
          onClick={() => {
            setOpen(false);
            setError('');
          }}
          disabled={saving}
          className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 px-3.5 py-1.5 text-xs font-bold text-gray-300 hover:border-zinc-500"
        >
          <X className="h-4 w-4" />
          Renunță
        </button>
      </div>
    </div>
  );
}