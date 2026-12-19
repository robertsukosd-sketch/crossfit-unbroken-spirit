import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import {
  addDays,
  differenceInCalendarWeeks,
  format,
  isSameDay,
  parseISO,
  startOfWeek,
} from 'date-fns';
import { ro } from 'date-fns/locale';
import { todayISO } from '@/lib/programUtils';

const WEEKDAYS = ['Lu', 'Ma', 'Mi', 'Jo', 'Vi', 'Sâ', 'Du'];
const toISO = (date) => format(date, 'yyyy-MM-dd');

/**
 * Week calendar: shows one week at a time (Mon–Sun) in a horizontally
 * scrollable, snap-aligned strip so any week can be reached by swiping or
 * with the arrows. Days present in `dates` are highlighted with a dot.
 */
export default function ResultsCalendar({
  dates,
  selectedDate,
  onSelect,
  minDate,
  maxDate,
  title = 'Calendar rezultate',
  hint = 'Glisează orizontal sau folosește săgețile pentru a naviga între săptămâni. Punctul albastru marchează zilele cu rezultate.',
}) {
  const today = useMemo(() => parseISO(todayISO()), []);
  const currentWeekStart = useMemo(() => startOfWeek(today, { weekStartsOn: 1 }), [today]);
  const dateSet = useMemo(() => new Set((dates || []).filter(Boolean)), [dates]);

  const weeks = useMemo(() => {
    const offsetOf = (value) =>
      differenceInCalendarWeeks(
        startOfWeek(parseISO(value), { weekStartsOn: 1 }),
        currentWeekStart,
        { weekStartsOn: 1 }
      );
    const offsets = (dates || []).filter(Boolean).map(offsetOf);
    const minOffset = minDate ? offsetOf(minDate) : Math.min(0, ...offsets);
    const maxOffset = maxDate ? Math.max(offsetOf(maxDate), 0) : Math.max(0, ...offsets);
    const list = [];
    for (let offset = minOffset; offset <= maxOffset; offset += 1) {
      const start = addDays(currentWeekStart, offset * 7);
      list.push({ offset, start, end: addDays(start, 6) });
    }
    return list;
  }, [dates, currentWeekStart, minDate, maxDate]);

  const currentIndex = Math.max(0, weeks.findIndex((w) => w.offset === 0));
  const selectedIndex = useMemo(() => {
    if (!selectedDate) return -1;
    return weeks.findIndex(
      (week) => selectedDate >= toISO(week.start) && selectedDate <= toISO(week.end)
    );
  }, [weeks, selectedDate]);
  const initialIndex = selectedIndex >= 0 ? selectedIndex : currentIndex;

  const [weekIndex, setWeekIndex] = useState(initialIndex);
  const scrollRef = useRef(null);
  const initializedRef = useRef(false);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el || initializedRef.current) return;
    el.scrollLeft = initialIndex * el.clientWidth;
    setWeekIndex(initialIndex);
    initializedRef.current = true;
  }, [initialIndex]);

  const goToWeek = (index) => {
    const el = scrollRef.current;
    if (!el) return;
    const clamped = Math.min(Math.max(index, 0), weeks.length - 1);
    el.scrollTo({ left: clamped * el.clientWidth, behavior: 'smooth' });
    setWeekIndex(clamped);
  };

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el || el.clientWidth === 0) return;
    const idx = Math.round(el.scrollLeft / el.clientWidth);
    setWeekIndex(Math.min(Math.max(idx, 0), weeks.length - 1));
  };

  const activeWeek = weeks[weekIndex] || weeks[initialIndex];

  return (
    <div className="w-full rounded-2xl border border-zinc-800 bg-zinc-900/60 p-3 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-sm font-black text-white">
          <CalendarDays className="h-4 w-4 text-sky-300" />
          {title}
        </h3>
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-gray-300">
            {activeWeek
              ? `${format(activeWeek.start, 'd MMM', { locale: ro })} – ${format(
                  activeWeek.end,
                  'd MMM yyyy',
                  { locale: ro }
                )}`
              : ''}
          </span>
          {activeWeek && activeWeek.offset !== 0 && (
            <button
              type="button"
              onClick={() => goToWeek(currentIndex)}
              className="rounded-full border border-zinc-700 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-sky-300 transition hover:border-sky-400"
            >
              Săptămâna curentă
            </button>
          )}
          <button
            type="button"
            onClick={() => goToWeek(weekIndex - 1)}
            disabled={weekIndex <= 0}
            aria-label="Săptămâna anterioară"
            className="rounded-full border border-zinc-700 p-1 text-gray-100 transition hover:border-sky-400 hover:text-sky-200 disabled:opacity-30 disabled:hover:border-zinc-700 disabled:hover:text-gray-100"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => goToWeek(weekIndex + 1)}
            disabled={weekIndex >= weeks.length - 1}
            aria-label="Săptămâna următoare"
            className="rounded-full border border-zinc-700 p-1 text-gray-100 transition hover:border-sky-400 hover:text-sky-200 disabled:opacity-30 disabled:hover:border-zinc-700 disabled:hover:text-gray-100"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="mt-3 flex snap-x snap-mandatory overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {weeks.map((week) => (
          <div
            key={week.offset}
            className="grid w-full flex-shrink-0 snap-center grid-cols-7 gap-1 px-0.5"
          >
            {Array.from({ length: 7 }, (_, dayIndex) => addDays(week.start, dayIndex)).map(
              (date, dayIndex) => {
                const key = toISO(date);
                const isBeforeStart = Boolean(minDate && key < minDate);
                const hasDay = dateSet.has(key) && !isBeforeStart;
                const selected = key === selectedDate;
                const isToday = isSameDay(date, today);
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => onSelect(key)}
                    disabled={isBeforeStart}
                    className={`relative rounded-lg border px-1 py-1.5 text-center transition ${
                      isBeforeStart
                        ? 'cursor-not-allowed border-zinc-800 bg-zinc-900/60 text-gray-600'
                        : selected
                          ? 'border-sky-300 bg-sky-500 text-white'
                          : hasDay
                            ? 'border-sky-400 bg-sky-500/25 text-sky-100 hover:bg-sky-500/40'
                            : 'border-zinc-700 bg-zinc-800/60 text-gray-200 hover:border-zinc-500 hover:bg-zinc-800'
                    }`}
                  >
                    <span className="block text-[10px] font-bold uppercase tracking-wide opacity-80">
                      {WEEKDAYS[dayIndex]}
                    </span>
                    <span className="block text-sm font-black leading-tight">
                      {format(date, 'd')}
                    </span>
                    <span className="block text-[10px] opacity-70">
                      {format(date, 'MMM', { locale: ro })}
                    </span>
                    {hasDay && (
                      <span
                        className={`absolute right-1 top-1 h-1.5 w-1.5 rounded-full ${
                          selected ? 'bg-white' : 'bg-sky-300'
                        }`}
                      />
                    )}
                    {isToday && !selected && (
                      <span className="absolute inset-x-2 bottom-1 h-0.5 rounded-full bg-sky-300" />
                    )}
                  </button>
                );
              }
            )}
          </div>
        ))}
      </div>
      <p className="mt-1 text-[10px] text-gray-500">{hint}</p>
    </div>
  );
}