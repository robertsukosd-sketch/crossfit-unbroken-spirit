import React, { useEffect, useMemo, useState } from 'react';
import { History } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { formatProgramDate } from '@/lib/programUtils';
import ResultsCalendar from '@/components/program/ResultsCalendar';

/** Member's full history of saved section results, browsed with the same calendar as the program. */
export default function ResultsHistory() {
  const { user } = useAuth();
  const [records, setRecords] = useState([]);
  const [selectedDate, setSelectedDate] = useState(null);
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

  const dates = useMemo(
    () =>
      [...new Set(records.map((record) => record.date).filter(Boolean))].sort(),
    [records]
  );

  useEffect(() => {
    if (!selectedDate && dates.length > 0) {
      setSelectedDate(dates[dates.length - 1]);
    }
  }, [dates, selectedDate]);

  const selectedItems = useMemo(
    () =>
      records
        .filter((record) => record.date === selectedDate)
        .sort((a, b) => Number(a.section_index) - Number(b.section_index)),
    [records, selectedDate]
  );

  return (
    <section
      id="istoric-rezultate"
      className="mt-10 scroll-mt-6 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 sm:p-6"
    >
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

      {!loading && !error && dates.length === 0 && (
        <p className="mt-4 text-sm text-gray-400">Nu ai încă rezultate salvate.</p>
      )}

      {!loading && !error && dates.length > 0 && (
        <>
          <div className="mt-4">
            <ResultsCalendar
              dates={dates}
              selectedDate={selectedDate}
              onSelect={setSelectedDate}
              minDate={dates[0]}
              maxDate={dates[dates.length - 1]}
              monthPicker
              title="Calendar rezultate"
              hint="Glisează orizontal sau folosește săgețile pentru a naviga între săptămâni. Punctul albastru marchează zilele cu rezultate."
            />
          </div>

          <div className="mt-4">
            {selectedDate && selectedItems.length > 0 ? (
              <>
                <p className="text-xs font-bold uppercase tracking-wide text-sky-300">
                  {formatProgramDate(selectedDate)}
                </p>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  {selectedItems.map((item) => (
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
              </>
            ) : (
              <p className="text-sm text-gray-400">
                Nu ai rezultate salvate pentru această zi. Alege o zi marcată cu punct albastru.
              </p>
            )}
          </div>
        </>
      )}
    </section>
  );
}