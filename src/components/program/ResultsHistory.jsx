import React, { useEffect, useState } from 'react';
import { History } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { formatProgramDate } from '@/lib/programUtils';

/** Member's full history of saved section results, grouped by program day. */
export default function ResultsHistory() {
  const { user } = useAuth();
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user?.id) return;
    let active = true;
    (async () => {
      try {
        const res = await base44.entities.ProgramResult.filter(
          { created_by_id: user.id },
          { sort: '-date', limit: 1000 }
        );
        if (active) setRecords(res.items || []);
      } catch (e) {
        if (active) setError(e.message || 'Nu am putut încărca istoricul.');
      }
      if (active) setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [user?.id]);

  const groups = [];
  for (const record of records) {
    let group = groups.find((g) => g.date === record.date);
    if (!group) {
      group = { date: record.date, items: [] };
      groups.push(group);
    }
    group.items.push(record);
  }
  groups.forEach((group) =>
    group.items.sort((a, b) => Number(a.section_index) - Number(b.section_index))
  );

  return (
    <section className="mt-10 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <History className="mt-0.5 h-6 w-6 flex-shrink-0 text-sky-400" />
        <div>
          <h2 className="text-xl font-black sm:text-2xl">Istoricul rezultatelor</h2>
          <p className="mt-1 text-sm text-gray-400">
            Toate rezultatele tale salvate pe zile. Vizibile doar pentru tine și administratori.
          </p>
        </div>
      </div>

      {loading && <p className="mt-4 text-sm text-gray-400">Se încarcă...</p>}
      {error && <p className="mt-4 text-sm text-red-400">{error}</p>}

      {!loading && !error && groups.length === 0 && (
        <p className="mt-4 text-sm text-gray-400">Nu ai încă rezultate salvate.</p>
      )}

      <div className="mt-4 space-y-4">
        {groups.map((group) => (
          <div key={group.date}>
            <p className="text-xs font-bold uppercase tracking-wide text-sky-300">
              {formatProgramDate(group.date)}
            </p>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {group.items.map((item) => (
                <div
                  key={item.id}
                  className="rounded-lg border border-zinc-800 bg-black/40 px-3 py-2"
                >
                  <p className="text-[10px] font-bold uppercase tracking-wide text-gray-400">
                    {item.section_title || `Secțiunea ${Number(item.section_index) + 1}`}
                  </p>
                  <p className="mt-0.5 whitespace-pre-line text-sm text-gray-200">
                    {item.result}
                  </p>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}