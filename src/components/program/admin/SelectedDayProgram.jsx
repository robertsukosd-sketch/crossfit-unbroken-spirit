import React from 'react';
import DaySections from '@/components/program/DaySections';
import { formatProgramDate } from '@/lib/programUtils';

/** Program of the day picked in the week calendar. */
export default function SelectedDayProgram({ date, day }) {
  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
      <p className="font-bold text-white">{formatProgramDate(date)}</p>
      {!day ? (
        <p className="mt-2 text-sm text-gray-400">Nu există program publicat pentru această zi.</p>
      ) : (
        <>
          {day.title && <p className="mt-1 text-sm text-gray-400">{day.title}</p>}
          <DaySections day={day} />
        </>
      )}
    </div>
  );
}