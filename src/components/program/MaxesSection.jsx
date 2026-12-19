import React, { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, Trophy } from 'lucide-react';
import { MAX_GROUPS } from '@/lib/maxes';
import { fetchMemberMaxRecords } from '@/lib/memberMax';
import MaxRow from './MaxRow';

export default function MaxesSection({ user, onSaved }) {
  const [records, setRecords] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeGroup, setActiveGroup] = useState(MAX_GROUPS[0].id);
  const [open, setOpen] = useState(false);

  const activeGroupDef = MAX_GROUPS.find((g) => g.id === activeGroup) || MAX_GROUPS[0];

  const load = async () => {
    setRecords(await fetchMemberMaxRecords(user.id));
  };

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        await load();
      } catch (e) {
        if (active) setError(e.message || 'Could not load your maxes.');
      }
      if (active) setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [user.id]);

  const handleSaved = async () => {
    await load();
    if (onSaved) await onSaved();
  };

  return (
    <section className="mt-4 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 sm:p-6 lg:mt-6">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="block w-full text-left"
      >
        <div className="flex items-center gap-3">
          <Trophy className="h-6 w-6 flex-shrink-0 text-sky-400" />
          <h2 className="min-w-0 flex-1 text-xl font-black sm:text-2xl">Benchmarks</h2>
          <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full border border-zinc-700 text-gray-300">
            {open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </span>
        </div>
        <p className="mt-2 text-sm text-gray-400">
          1RM, best times and max reps. Tap the pencil to edit a value.
        </p>
      </button>

      {open && loading && <p className="mt-4 text-sm text-gray-400">Loading...</p>}
      {open && error && <p className="mt-4 text-sm text-red-400">{error}</p>}

      {open && !loading && !error && (
        <div className="mt-5">
          <div role="tablist" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {MAX_GROUPS.map((group) => (
              <button
                key={group.id}
                type="button"
                role="tab"
                aria-selected={activeGroup === group.id}
                onClick={() => setActiveGroup(group.id)}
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
            {activeGroupDef.items.map((item) => (
              <MaxRow
                key={item.key}
                item={item}
                unit={item.unit || activeGroupDef.unit}
                existing={records[item.key]}
                user={user}
                onSaved={handleSaved}
              />
            ))}
          </div>
        </div>
      )}
    </section>
  );
}