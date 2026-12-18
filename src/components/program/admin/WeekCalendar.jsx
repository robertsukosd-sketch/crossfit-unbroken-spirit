import React from 'react';
import { CalendarDays } from 'lucide-react';
import { addDays, format, isSameDay, parseISO, startOfWeek } from 'date-fns';
import { ro } from 'date-fns/locale';
import { todayISO } from '@/lib/programUtils';

const WEEKDAYS = ['Lu', 'Ma', 'Mi', 'Jo', 'Vi', 'Sâ', 'Du'];
const toISO = (date) => format(date, 'yyyy-MM-dd');

/**
 * Two-week day picker: shows the current week (Mon–Sun); the next week
 * is revealed by scrolling horizontally. Stretches to page width on desktop.
 */
export default function WeekCalendar({ days, selectedDate, onSelect }) {
  const today = parseISO(todayISO());
  const weekStart = startOfWeek(today, { weekStartsOn: 1 });
  const weeks = [0, 1].map((offset) => {
    const start = addDays(weekStart, offset * 7);
    return Array.from({ length: 7 }, (_, i) => addDays(start, i));
  });
  const dayDates = new Set((days || []).map((day) => day.date));

  return (
    <div className="w-full rounded-2xl border border-zinc-700 bg-zinc-800/80 p-3">
      <div className="flex items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 text-sm font-black text-white">
          <CalendarDays className="h-4 w-4 text-sky-300" />
          Calendar zile
        </h3>
        <span className="text-[10px] font-bold uppercase tracking-wide text-gray-300">
          Glisează pentru săptămâna viitoare →
        </span>
      </div>
      <div className="mt-2 flex snap-x snap-mandatory overflow-x-auto pb-1">
        {weeks.map((week, weekIndex) => (
          <div key={weekIndex} className="w-full flex-shrink-0 snap-start pr-1">
            <p className="mb-1 text-[10px] font-bold uppercase tracking-wide text-gray-300">
              {weekIndex === 0 ? 'Săptămâna curentă' : 'Săptămâna viitoare'}
            </p>
            <div className="grid grid-cols-7 gap-1">
              {week.map((date, dayIndex) => {
                const key = toISO(date);
                const hasDay = dayDates.has(key);
                const selected = key === selectedDate;
                const isToday = isSameDay(date, today);
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => onSelect(key)}
                    className={`relative rounded-lg border px-1 py-1.5 text-center transition ${
                      selected
                        ? 'border-sky-300 bg-sky-500 text-white'
                        : hasDay
                          ? 'border-sky-400 bg-sky-500/25 text-sky-100 hover:bg-sky-500/40'
                          : 'border-zinc-600 bg-zinc-700/60 text-gray-100 hover:border-zinc-400 hover:bg-zinc-700'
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
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}