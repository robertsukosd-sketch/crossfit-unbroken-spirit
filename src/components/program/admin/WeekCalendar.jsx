import React from 'react';
import { CalendarDays } from 'lucide-react';
import { addDays, format, isSameDay, parseISO, startOfWeek } from 'date-fns';
import { ro } from 'date-fns/locale';
import { todayISO } from '@/lib/programUtils';

const WEEKDAYS = ['Lu', 'Ma', 'Mi', 'Jo', 'Vi', 'Sâ', 'Du'];
const toISO = (date) => format(date, 'yyyy-MM-dd');

/**
 * Two-week day picker: current week (Mon–Sun) and next week.
 * Days that have a published program are marked with a dot.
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
    <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
      <h3 className="flex items-center gap-2 text-lg font-black">
        <CalendarDays className="h-5 w-5 text-sky-400" />
        Calendar zile
      </h3>
      <div className="mt-3 space-y-3">
        {weeks.map((week, weekIndex) => (
          <div key={weekIndex}>
            <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-gray-500">
              {weekIndex === 0 ? 'Săptămâna curentă' : 'Săptămâna viitoare'}
            </p>
            <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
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
                    className={`relative rounded-xl border px-1 py-2 text-center transition ${
                      selected
                        ? 'border-blue-500 bg-blue-600 text-white'
                        : hasDay
                          ? 'border-blue-500/40 bg-blue-500/10 text-sky-200 hover:border-blue-500'
                          : 'border-zinc-800 bg-black/40 text-gray-400 hover:border-zinc-600'
                    }`}
                  >
                    <span className="block text-[10px] font-bold uppercase tracking-wide opacity-70">
                      {WEEKDAYS[dayIndex]}
                    </span>
                    <span className="block text-base font-black leading-tight">
                      {format(date, 'd')}
                    </span>
                    <span className="block text-[10px] opacity-60">
                      {format(date, 'MMM', { locale: ro })}
                    </span>
                    {hasDay && (
                      <span
                        className={`absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full ${
                          selected ? 'bg-white' : 'bg-sky-400'
                        }`}
                      />
                    )}
                    {isToday && !selected && (
                      <span className="absolute inset-x-2 bottom-1 h-0.5 rounded-full bg-sky-400" />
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