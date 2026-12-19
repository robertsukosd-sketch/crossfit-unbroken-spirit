import React, { useEffect, useMemo, useState } from 'react';
import { base44 } from '@/api/base44Client';
import ResultsCalendar from '@/components/program/ResultsCalendar';
import { todayISO } from '@/lib/programUtils';

const toItems = (res) => (Array.isArray(res) ? res : res?.items || []);

/** Sections a member sees for the day: their own program's day plus kept results of removed sections. */
const buildMemberSections = (day, memberResults) => {
  const base = (day?.sections || []).map((s, i) => ({
    index: i,
    title: s.title || `Section ${i + 1}`,
    content: s.content || '',
  }));
  const known = new Set(base.map((s) => s.index));
  const extras = new Map();
  memberResults.forEach((r) => {
    if (r.section_deleted || !known.has(r.section_index)) {
      if (!extras.has(r.section_index)) {
        extras.set(r.section_index, {
          index: r.section_index,
          title: r.section_title || 'Untitled section',
          content: '',
          deleted: Boolean(r.section_deleted),
          dayGone: !day,
        });
      }
    }
  });
  const extraSecs = [...extras.values()].sort((a, b) => a.index - b.index);
  return [...base, ...extraSecs];
};

/** Admin view: all members' results per program day, with unlimited date history. */
export default function ResultsManager() {
  const [dates, setDates] = useState([]);
  const [selectedDate, setSelectedDate] = useState(todayISO());
  const [results, setResults] = useState([]);
  const [members, setMembers] = useState([]);
  const [programs, setPrograms] = useState([]);
  const [avatars, setAvatars] = useState({});
  const [days, setDays] = useState([]);
  const [expandedKey, setExpandedKey] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingDay, setLoadingDay] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [dateRes, reqRes, progRes, userRes] = await Promise.all([
          base44.entities.ProgramResult.list({ distinct: 'date' }),
          base44.entities.AccessRequest.filter({ status: 'approved' }, { limit: 500 }),
          base44.entities.TrainingProgram.list({ limit: 200 }),
          base44.entities.User.list(),
        ]);
        if (!active) return;
        const avatarUris = {};
        toItems(userRes).forEach((u) => {
          if (u.avatar_uri) avatarUris[u.id] = u.avatar_uri;
        });
        const signedAvatars = {};
        await Promise.all(
          Object.entries(avatarUris).map(async ([id, file_uri]) => {
            try {
              const res = await base44.integrations.Core.CreateFileSignedUrl({
                file_uri,
                expires_in: 3600,
              });
              if (res?.signed_url) signedAvatars[id] = res.signed_url;
            } catch {
              // photo unavailable
            }
          })
        );
        if (!active) return;
        setAvatars(signedAvatars);
        const programList = toItems(progRes);
        setPrograms(programList);
        const programName = (id) => programList.find((p) => p.id === id)?.name || '';
        setDates(toItems(dateRes).filter(Boolean));
        setMembers(
          toItems(reqRes).map((r) => ({
            id: r.user_id,
            name: r.user_name || r.user_email || '—',
            programId: r.program_id || '',
            program: programName(r.program_id),
          }))
        );
      } catch (e) {
        if (active) setError(e.message || 'Could not load the results.');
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
      setDays([]);
      return;
    }
    let active = true;
    (async () => {
      setLoadingDay(true);
      setError('');
      setExpandedKey(null);
      try {
        const [resPage, dayPage] = await Promise.all([
          base44.entities.ProgramResult.filter({ date: selectedDate }, { limit: 500 }),
          base44.entities.ProgramDay.filter({ date: selectedDate }, { limit: 50 }),
        ]);
        if (!active) return;
        setResults(toItems(resPage));
        setDays(toItems(dayPage));
      } catch (e) {
        if (active) setError(e.message || 'Could not load the day.');
      }
      if (active) setLoadingDay(false);
    })();
    return () => {
      active = false;
    };
  }, [selectedDate]);

  const daysByProgram = useMemo(() => {
    const map = new Map();
    days.forEach((day) => {
      if (day.program_id) map.set(day.program_id, day);
    });
    return map;
  }, [days]);

  const rows = useMemo(() => {
    const map = new Map();
    members.forEach((m) =>
      map.set(m.id, { id: m.id, name: m.name, programId: m.programId, program: m.program })
    );
    const programName = (id) => programs.find((p) => p.id === id)?.name || '';
    results.forEach((r) => {
      if (!map.has(r.user_id)) {
        map.set(r.user_id, {
          id: r.user_id,
          name: r.user_name || '—',
          programId: r.program_id || '',
          program: programName(r.program_id),
        });
      }
    });
    return [...map.values()].sort((a, b) => a.name.localeCompare(b.name, 'en'));
  }, [members, programs, results]);

  const hasDayContent = days.length > 0 || results.length > 0;

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-black sm:text-xl">Member results</h2>
        <p className="mt-1 text-sm text-gray-400">
          All members' results for every program day, across the full history.
        </p>
      </div>

      {loading && <p className="text-sm text-gray-400">Loading...</p>}
      {error && <p className="text-sm text-red-400">{error}</p>}

      {!loading && (
        <ResultsCalendar
          dates={dates}
          selectedDate={selectedDate}
          onSelect={(date) => {
            setExpandedKey(null);
            setSelectedDate(date);
          }}
          monthPicker
          title="Results calendar"
        />
      )}

      {loadingDay && <p className="text-sm text-gray-400">Loading day...</p>}

      {!loading && !loadingDay && !hasDayContent && (
        <p className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 text-sm text-gray-400">
          No program or results for this day.
        </p>
      )}

      {!loading && !loadingDay && hasDayContent && (
        <div className="overflow-x-auto rounded-2xl border border-zinc-800">
          <table className="w-full min-w-[560px] border-collapse text-sm">
            <thead>
              <tr className="bg-zinc-900/80 text-left">
                <th className="w-56 px-3 py-2.5 text-xs font-bold uppercase tracking-wide text-sky-300">
                  Member
                </th>
                <th className="px-3 py-2.5 text-xs font-bold uppercase tracking-wide text-sky-300">
                  Results
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 && (
                <tr>
                  <td colSpan={2} className="px-3 py-4 text-sm text-gray-400">
                    No members for this day.
                  </td>
                </tr>
              )}
              {rows.map((row) => {
                const rowDay = daysByProgram.get(row.programId) || null;
                const memberResults = results.filter(
                  (r) => r.user_id === row.id && (r.program_id || '') === (row.programId || '')
                );
                const sections = buildMemberSections(rowDay, memberResults);
                const resultFor = (sectionIndex) =>
                  memberResults.find((r) => r.section_index === sectionIndex)?.result || '';
                return (
                  <tr key={row.id} className="border-t border-zinc-800 align-top">
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-2.5">
                        {avatars[row.id] && (
                          <img
                            src={avatars[row.id]}
                            alt=""
                            className="h-9 w-9 flex-shrink-0 rounded-full border border-zinc-700 object-cover"
                          />
                        )}
                        <div className="min-w-0">
                          <p className="font-bold text-white">{row.name}</p>
                          {row.program && (
                            <p className="mt-0.5 text-xs font-medium text-gray-400">
                              {row.program}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      {sections.length === 0 ? (
                        <span className="text-gray-500">—</span>
                      ) : (
                        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                          {sections.map((section) => {
                            const value = resultFor(section.index);
                            const cellKey = `${row.id}-${section.index}`;
                            const expanded = expandedKey === cellKey;
                            return (
                              <button
                                key={section.index}
                                type="button"
                                onClick={() => setExpandedKey(expanded ? null : cellKey)}
                                aria-expanded={expanded}
                                className={`rounded-lg border px-2.5 py-2 text-left transition ${
                                  expanded
                                    ? 'col-span-full border-sky-400 bg-sky-500/10'
                                    : 'border-zinc-800 bg-black/40 hover:border-zinc-600'
                                }`}
                              >
                                <p className="text-[10px] font-bold uppercase tracking-wide text-sky-300">
                                  {section.title}
                                </p>
                                {section.deleted && (
                                  <span className="mt-1 inline-flex rounded-full border border-red-500/40 bg-red-500/10 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-red-300">
                                    Deleted section
                                  </span>
                                )}
                                <p
                                  className={`mt-0.5 whitespace-pre-line text-sm ${
                                    value ? 'text-gray-200' : 'text-gray-600'
                                  }`}
                                >
                                  {value || '—'}
                                </p>
                                {expanded && (
                                  <div className="mt-2 border-t border-zinc-700/80 pt-2">
                                    <p className="text-[10px] font-bold uppercase tracking-wide text-gray-400">
                                      Section program
                                    </p>
                                    {section.deleted ? (
                                      <p className="mt-1 text-xs text-gray-500">
                                        The section was removed from the program. The member's result was kept.
                                      </p>
                                    ) : section.dayGone ? (
                                      <p className="mt-1 text-xs text-gray-500">
                                        The schedule for this day was removed from the program. The member's result was kept.
                                      </p>
                                    ) : section.content ? (
                                      <p className="mt-1 whitespace-pre-line text-xs leading-5 text-gray-300">
                                        {section.content}
                                      </p>
                                    ) : (
                                      <p className="mt-1 text-xs text-gray-500">
                                        The section has no content in the program.
                                      </p>
                                    )}
                                  </div>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}