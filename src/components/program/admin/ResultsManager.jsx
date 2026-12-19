import React, { useEffect, useMemo, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { formatProgramDate } from '@/lib/programUtils';

const toItems = (res) => (Array.isArray(res) ? res : res?.items || []);

/** Admin view: all members' results per program day, with unlimited date history. */
export default function ResultsManager() {
  const [dates, setDates] = useState([]);
  const [selectedDate, setSelectedDate] = useState('');
  const [results, setResults] = useState([]);
  const [members, setMembers] = useState([]);
  const [sections, setSections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingDay, setLoadingDay] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [dateRes, reqRes] = await Promise.all([
          base44.entities.ProgramResult.list({ distinct: 'date' }),
          base44.entities.AccessRequest.filter({ status: 'approved' }, { limit: 500 }),
        ]);
        const dateList = toItems(dateRes)
          .filter(Boolean)
          .sort((a, b) => String(b).localeCompare(String(a)));
        if (!active) return;
        setDates(dateList);
        setSelectedDate(dateList[0] || '');
        setMembers(
          toItems(reqRes).map((r) => ({
            id: r.user_id,
            name: r.user_name || r.user_email || '—',
          }))
        );
      } catch (e) {
        if (active) setError(e.message || 'Nu am putut încărca rezultatele.');
      }
      if (active) setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedDate) {
      setResults([]);
      setSections([]);
      return;
    }
    let active = true;
    (async () => {
      setLoadingDay(true);
      setError('');
      try {
        const [resPage, dayPage] = await Promise.all([
          base44.entities.ProgramResult.filter({ date: selectedDate }, { limit: 500 }),
          base44.entities.ProgramDay.filter({ date: selectedDate }, { limit: 10 }),
        ]);
        if (!active) return;
        const items = toItems(resPage);
        setResults(items);
        const day = toItems(dayPage)[0];
        let secs = (day?.sections || []).map((s, i) => ({
          index: i,
          title: s.title || `Secțiunea ${i + 1}`,
        }));
        if (secs.length === 0) {
          const map = new Map();
          items.forEach((r) => {
            if (!map.has(r.section_index)) {
              map.set(r.section_index, r.section_title || `Secțiunea ${Number(r.section_index) + 1}`);
            }
          });
          secs = [...map.entries()]
            .sort((a, b) => a[0] - b[0])
            .map(([index, title]) => ({ index, title }));
        }
        setSections(secs);
      } catch (e) {
        if (active) setError(e.message || 'Nu am putut încărca ziua.');
      }
      if (active) setLoadingDay(false);
    })();
    return () => {
      active = false;
    };
  }, [selectedDate]);

  const rows = useMemo(() => {
    const map = new Map();
    members.forEach((m) => map.set(m.id, { id: m.id, name: m.name }));
    results.forEach((r) => {
      if (!map.has(r.user_id)) {
        map.set(r.user_id, { id: r.user_id, name: r.user_name || '—' });
      }
    });
    return [...map.values()].sort((a, b) => a.name.localeCompare(b.name, 'ro'));
  }, [members, results]);

  const resultFor = (userId, sectionIndex) =>
    results.find((r) => r.user_id === userId && r.section_index === sectionIndex)?.result || '';

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-black sm:text-xl">Rezultatele membrilor</h2>
        <p className="mt-1 text-sm text-gray-400">
          Rezultatele tuturor membrilor pe fiecare zi de program, pe toată perioada.
        </p>
      </div>

      {loading && <p className="text-sm text-gray-400">Se încarcă...</p>}
      {error && <p className="text-sm text-red-400">{error}</p>}

      {!loading && dates.length === 0 && (
        <p className="text-sm text-gray-400">Nu există încă rezultate înregistrate.</p>
      )}

      {!loading && dates.length > 0 && (
        <>
          <div className="flex gap-2 overflow-x-auto pb-2">
            {dates.map((date) => (
              <button
                key={date}
                type="button"
                onClick={() => setSelectedDate(date)}
                className={`flex-shrink-0 whitespace-nowrap rounded-xl border px-3 py-2 text-xs font-bold transition ${
                  selectedDate === date
                    ? 'border-blue-500 bg-blue-600/20 text-white'
                    : 'border-zinc-800 bg-zinc-900/60 text-gray-300 hover:border-zinc-600'
                }`}
              >
                {formatProgramDate(date)}
              </button>
            ))}
          </div>

          {loadingDay && <p className="text-sm text-gray-400">Se încarcă ziua...</p>}

          {!loadingDay && (
            <div className="overflow-x-auto rounded-2xl border border-zinc-800">
              <table className="w-full min-w-[560px] border-collapse text-sm">
                <thead>
                  <tr className="bg-zinc-900/80 text-left">
                    <th className="w-56 px-3 py-2.5 text-xs font-bold uppercase tracking-wide text-sky-300">
                      Membru
                    </th>
                    <th className="px-3 py-2.5 text-xs font-bold uppercase tracking-wide text-sky-300">
                      Rezultate
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.length === 0 && (
                    <tr>
                      <td colSpan={2} className="px-3 py-4 text-sm text-gray-400">
                        Niciun membru pentru această zi.
                      </td>
                    </tr>
                  )}
                  {rows.map((row) => (
                    <tr key={row.id} className="border-t border-zinc-800 align-top">
                      <td className="px-3 py-3 font-bold text-white">{row.name}</td>
                      <td className="px-3 py-3">
                        {sections.length === 0 ? (
                          <span className="text-gray-500">—</span>
                        ) : (
                          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                            {sections.map((section) => {
                              const value = resultFor(row.id, section.index);
                              return (
                                <div
                                  key={section.index}
                                  className="rounded-lg border border-zinc-800 bg-black/40 px-2.5 py-2"
                                >
                                  <p className="text-[10px] font-bold uppercase tracking-wide text-sky-300">
                                    {section.title}
                                  </p>
                                  <p
                                    className={`mt-0.5 whitespace-pre-line text-sm ${
                                      value ? 'text-gray-200' : 'text-gray-600'
                                    }`}
                                  >
                                    {value || '—'}
                                  </p>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}