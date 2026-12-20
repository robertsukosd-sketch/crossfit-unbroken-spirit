import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import {
  addDays,
  differenceInCalendarWeeks,
  format,
  isSameDay,
  parseISO,
  startOfWeek,
} from 'date-fns';
import { enUS } from 'date-fns/locale';
import { todayISO } from '@/lib/programUtils';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Calendar } from '@/components/ui/calendar';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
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
  futureWeeks = 0,
  monthPicker = false,
  title = 'Calendar',
  hint = 'Swipe horizontally or use the arrows to move between weeks. The blue dot marks days with results.',
}) {
  const today = useMemo(() => parseISO(todayISO()), []);
  const [monthOpen, setMonthOpen] = useState(false);
  const currentWeekStart = useMemo(() => startOfWeek(today, { weekStartsOn: 1 }), [today]);
  const dateSet = useMemo(() => new Set((dates || []).filter(Boolean)), [dates]);
  const todayKey = toISO(today);
  // The current week is always reachable: a future start date never hides today.
  const effectiveMinDate = minDate && minDate > todayKey ? undefined : minDate;

  const weeks = useMemo(() => {
    const offsetOf = (value) => {
      const parsed = parseISO(value);
      if (!value || Number.isNaN(parsed.getTime())) return null;
      return differenceInCalendarWeeks(
        startOfWeek(parsed, { weekStartsOn: 1 }),
        currentWeekStart,
        { weekStartsOn: 1 }
      );
    };
    // The selected day's week is always reachable, even when it has no program yet.
    const offsets = [...(dates || []), selectedDate].filter(Boolean).map(offsetOf).filter((n) => n !== null);
    const maxOffset = maxDate
      ? Math.max(offsetOf(maxDate), 0)
      : Math.max(0, futureWeeks, ...offsets);
    const rawMinOffset = effectiveMinDate ? offsetOf(effectiveMinDate) : Math.min(0, ...offsets);
    const minOffset = Math.min(rawMinOffset, maxOffset);
    const list = [];
    for (let offset = minOffset; offset <= maxOffset; offset += 1) {
      const start = addDays(currentWeekStart, offset * 7);
      list.push({ offset, start, end: addDays(start, 6) });
    }
    return list;
  }, [dates, selectedDate, currentWeekStart, effectiveMinDate, maxDate, futureWeeks]);

  const currentIndex = Math.max(0, weeks.findIndex((w) => w.offset === 0));
  const selectedWeekIndex = useMemo(() => {
    if (!selectedDate) return -1;
    return weeks.findIndex(
      (week) => selectedDate >= toISO(week.start) && selectedDate <= toISO(week.end)
    );
  }, [weeks, selectedDate]);
  const initialIndex = selectedWeekIndex >= 0 ? selectedWeekIndex : currentIndex;

  const [weekIndex, setWeekIndex] = useState(initialIndex);
  const scrollRef = useRef(null);
  const initializedRef = useRef(false);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const target = Math.min(
      Math.max(selectedWeekIndex >= 0 ? selectedWeekIndex : weekIndex, 0),
      weeks.length - 1
    );
    el.scrollTo({
      left: target * el.clientWidth,
      behavior: initializedRef.current ? 'smooth' : 'auto',
    });
    setWeekIndex(target);
    initializedRef.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDate, weeks.length]);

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

  const arrows = (
    <>
      <button
        type="button"
        onClick={() => goToWeek(weekIndex - 1)}
        disabled={weekIndex <= 0}
        aria-label="Previous week"
        className="rounded-full border border-zinc-700 p-1 text-gray-100 transition hover:border-sky-400 hover:text-sky-200 disabled:opacity-30 disabled:hover:border-zinc-700 disabled:hover:text-gray-100"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={() => goToWeek(weekIndex + 1)}
        disabled={weekIndex >= weeks.length - 1}
        aria-label="Next week"
        className="rounded-full border border-zinc-700 p-1 text-gray-100 transition hover:border-sky-400 hover:text-sky-200 disabled:opacity-30 disabled:hover:border-zinc-700 disabled:hover:text-gray-100"
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </>
  );

  return (
    <div className="w-full rounded-2xl border border-zinc-800 bg-zinc-900/60 p-3 sm:p-4">
      <div className="flex items-center gap-2">
        {monthPicker ? (
          <button
            type="button"
            onClick={() => setMonthOpen(true)}
            className="flex flex-shrink-0 items-center gap-2 text-sm font-black text-white transition hover:text-sky-300"
          >
            <CalendarDays className="h-4 w-4 text-sky-300" />
            {title}
            <ChevronDown className="h-4 w-4 text-gray-400" />
          </button>
        ) : (
          <h3 className="flex flex-shrink-0 items-center gap-2 text-sm font-black text-white">
            <CalendarDays className="h-4 w-4 text-sky-300" />
            {title}
          </h3>
        )}
        <span className="min-w-0 flex-1 whitespace-nowrap text-center text-[11px] font-bold leading-tight text-gray-300 sm:text-xs">
          {activeWeek
            ? `${format(activeWeek.start, 'd MMM', { locale: enUS })} – ${format(
                activeWeek.end,
                'd MMM yyyy',
                { locale: enUS }
              )}`
            : ''}
        </span>
        <div className="hidden flex-shrink-0 items-center gap-2 sm:flex">{arrows}</div>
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
                const isBeforeStart = Boolean(effectiveMinDate && key < effectiveMinDate);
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
                      {format(date, 'MMM', { locale: enUS })}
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
      <div className="mt-2 flex items-center justify-end gap-2 sm:hidden">{arrows}</div>

      {monthPicker && (
        <Dialog open={monthOpen} onOpenChange={setMonthOpen}>
          <DialogContent className="w-auto max-w-[calc(100vw-2rem)] border-zinc-800 bg-zinc-900 p-4 text-white">
            <DialogHeader>
              <DialogTitle className="text-sm font-black text-white">
                Pick a day from the calendar
              </DialogTitle>
            </DialogHeader>
            <div className="flex justify-center">
              <Calendar
                mode="single"
                locale={enUS}
                weekStartsOn={1}
                selected={selectedDate ? parseISO(selectedDate) : undefined}
                defaultMonth={selectedDate ? parseISO(selectedDate) : today}
                fromDate={effectiveMinDate ? parseISO(effectiveMinDate) : undefined}
                toDate={maxDate ? parseISO(maxDate) : undefined}
                onSelect={(date) => {
                  if (!date) return;
                  onSelect(toISO(date));
                  setMonthOpen(false);
                }}
                className="rounded-xl border border-zinc-800 bg-zinc-950 text-white"
                classNames={{
                  caption_label: 'text-sm font-bold text-white',
                  head_cell: 'w-8 rounded-md text-[0.8rem] font-normal text-gray-400',
                  nav_button:
                    'inline-flex h-7 w-7 items-center justify-center rounded-full border border-zinc-700 bg-transparent p-0 text-gray-200 hover:border-sky-400 hover:text-sky-300',
                  day: 'inline-flex h-8 w-8 items-center justify-center rounded-md p-0 text-sm font-normal text-gray-100 hover:bg-zinc-800 aria-selected:opacity-100',
                  day_selected:
                    'bg-sky-500 text-white hover:bg-sky-500 focus:bg-sky-500',
                  day_today: 'bg-zinc-800 text-white',
                  day_outside: 'text-gray-600',
                  day_disabled:
                    'cursor-not-allowed text-gray-600 opacity-40 hover:bg-transparent',
                }}
              />
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}