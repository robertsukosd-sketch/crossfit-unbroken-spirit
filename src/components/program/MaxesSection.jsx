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
        if (active) setError(e.message || 'Nu am putut încărca maximalele.');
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
    <section className="mt-10 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 sm:p-6">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="flex w-full items-start gap-3 text-left"
      >
        <Trophy className="mt-0.5 h-6 w-6 flex-shrink-0 text-sky-400" />
        <div className="min-w-0 flex-1">
          <h2 className="text-xl font-black sm:text-2xl">Maximalele mele</h2>
          <p className="mt-1 text-sm text-gray-400">
            1RM, timpi și repetări maxime. Apasă pe creion pentru a edita o valoare. Vizibile doar pentru tine și administratori.
          </p>
        </div>
        <span className="mt-0.5 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full border border-zinc-700 text-gray-300">
          {open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </span>
      </button>

      {open && loading && <p className="mt-4 text-sm text-gray-400">Se încarcă...</p>}
      {open && error && <p className="mt-4 text-sm text-red-400">{error}</p>}

      {open && !loading && !error && (
        <div className="mt-5">
          <div role="tablist" className="grid grid-cols-3 gap-2">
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
                unit={activeGroupDef.unit}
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