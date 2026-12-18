import React, { useEffect, useState } from 'react';
import { Trophy, Pencil, Check, X } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { MAX_GROUPS, formatMax, parseMax } from '@/lib/maxes';

export default function MaxesSection({ user, onSaved }) {
  const [records, setRecords] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editingKey, setEditingKey] = useState(null);
  const [draft, setDraft] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [activeGroup, setActiveGroup] = useState(MAX_GROUPS[0].id);

  const activeGroupDef = MAX_GROUPS.find((g) => g.id === activeGroup) || MAX_GROUPS[0];

  const switchGroup = (id) => {
    setActiveGroup(id);
    setEditingKey(null);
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

  const startEdit = (key, unit) => {
    const existing = records[key];
    setEditingKey(key);
    setDraft(existing ? formatMax(existing.value, unit).replace(/\s?(kg|reps)$/, '') : '');
    setFormError('');
  };

  const save = async (key, unit) => {
    const parsed = parseMax(draft, unit);
    if (parsed.error) {
      setFormError(parsed.error);
      return;
    }
    setSaving(true);
    setFormError('');
    try {
      const existing = records[key];
      if (existing) {
        await base44.entities.MemberMax.update(existing.id, { value: parsed.value });
      } else {
        await base44.entities.MemberMax.create({
          user_id: user.id,
          user_name: user.full_name || user.email || '',
          movement: key,
          value: parsed.value,
        });
      }
      await load();
      if (onSaved) await onSaved();
      setEditingKey(null);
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

          <p className="mt-4 text-xs font-bold uppercase tracking-wide text-sky-300">
            {activeGroupDef.title}
          </p>

          <div className="mt-2 divide-y divide-zinc-800">
            {activeGroupDef.items.map((item) => {
              const existing = records[item.key];
              const editing = editingKey === item.key;
              return (
                <div
                  key={item.key}
                  className="flex flex-wrap items-center justify-between gap-2 py-2.5"
                >
                  <span className="text-sm text-gray-200">{item.label}</span>

                  {editing ? (
                    <div className="flex items-center gap-1.5">
                      <input
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') save(item.key, activeGroupDef.unit);
                          if (e.key === 'Escape') setEditingKey(null);
                        }}
                        autoFocus
                        inputMode={activeGroupDef.unit === 'time' ? 'text' : 'decimal'}
                        placeholder={activeGroupDef.unit === 'time' ? 'mm:ss' : activeGroupDef.unit}
                        className="w-24 rounded-lg border border-zinc-700 bg-black px-2 py-1.5 text-right text-sm text-white focus:border-blue-500 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => save(item.key, activeGroupDef.unit)}
                        disabled={saving}
                        aria-label="Salvează"
                        className="rounded-full bg-blue-600 p-1.5 text-white hover:bg-blue-500 disabled:opacity-50"
                      >
                        <Check className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingKey(null)}
                        disabled={saving}
                        aria-label="Renunță"
                        className="rounded-full border border-zinc-700 p-1.5 text-gray-300 hover:border-zinc-500"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-sm font-bold ${existing ? 'text-white' : 'text-gray-500'}`}
                      >
                        {existing ? formatMax(existing.value, activeGroupDef.unit) : '—'}
                      </span>
                      <button
                        type="button"
                        onClick={() => startEdit(item.key, activeGroupDef.unit)}
                        aria-label={`Editează ${item.label}`}
                        className="rounded-full border border-zinc-700 p-1.5 text-gray-300 hover:border-blue-500 hover:text-sky-300"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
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