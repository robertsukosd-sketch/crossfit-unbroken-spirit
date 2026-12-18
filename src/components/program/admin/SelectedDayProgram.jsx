import React from 'react';
import { Plus } from 'lucide-react';
import DaySections from '@/components/program/DaySections';
import { formatProgramDate } from '@/lib/programUtils';

/** Program of the day picked in the week calendar. */
export default function SelectedDayProgram({ date, day, onAdd }) {
  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
      <p className="font-bold text-white">{formatProgramDate(date)}</p>
      {!day ? (
        <>
          <p className="mt-2 text-sm text-gray-400">Nu există program publicat pentru această zi.</p>
          {onAdd && (
            <button
              type="button"
              onClick={onAdd}
              className="mt-3 inline-flex items-center gap-2 rounded-full bg-blue-600 px-4 py-2 text-sm font-bold text-white hover:bg-blue-500"
            >
              <Plus className="h-4 w-4" />
              Adaugă program
            </button>
          )}
        </>
      ) : (
        <>
          {day.title && <p className="mt-1 text-sm text-gray-400">{day.title}</p>}
          <DaySections day={day} />
        </>
      )}
    </div>
  );
}