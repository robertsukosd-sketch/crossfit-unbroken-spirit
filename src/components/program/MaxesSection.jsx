import React, { useEffect, useState } from 'react';
import { Trophy } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { MAX_GROUPS } from '@/lib/maxes';
import MaxRow from './MaxRow';

export default function MaxesSection({ user, onSaved }) {
  const [records, setRecords] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeGroup, setActiveGroup] = useState(MAX_GROUPS[0].id);

  const activeGroupDef = MAX_GROUPS.find((g) => g.id === activeGroup) || MAX_GROUPS[0];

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

  const handleSaved = async () => {
    await load();
    if (onSaved) await onSaved();
  };

  return (
    <section className="mt-10 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <Trophy className="mt-0.5 h-6 w-6 flex-shrink-0 text-sky-400" />
        <div>
          <h2 className="text-xl font-black sm:text-2xl">Maximalele mele</h2>
          <p className="mt-1 text-sm text-gray-400">
            1RM, timpi și repetări maxime. Modificările se salvează automat. Vizibile doar pentru tine și administratori.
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