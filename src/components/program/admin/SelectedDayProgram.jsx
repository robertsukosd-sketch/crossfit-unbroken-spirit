import React from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import DaySections from '@/components/program/DaySections';
import { formatProgramDate } from '@/lib/programUtils';

/** Program of the day picked in the week calendar, with day actions. */
export default function SelectedDayProgram({
  date,
  day,
  onAdd,
  onEdit,
  onDelete,
  onSaveSection,
  onDeleteSection,
}) {
  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-bold text-white">{formatProgramDate(date)}</p>
        {day ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onEdit(day)}
              aria-label="Editează ziua"
              title="Editează ziua"
              className="rounded-full border border-zinc-700 p-2 text-gray-200 hover:border-blue-500 hover:text-sky-300"
            >
              <Pencil className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onDelete(day)}
              aria-label="Șterge ziua"
              title="Șterge ziua"
              className="rounded-full border border-red-500/40 p-2 text-red-300 hover:bg-red-500/10"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ) : (
          onAdd && (
            <button
              type="button"
              onClick={onAdd}
              className="inline-flex items-center gap-2 rounded-full bg-blue-600 px-4 py-2 text-sm font-bold text-white hover:bg-blue-500"
            >
              <Plus className="h-4 w-4" />
              Adaugă program
            </button>
          )
        )}
      </div>
      {day ? (
        <>
          {day.title && <p className="mt-1 text-sm text-gray-400">{day.title}</p>}
          <DaySections day={day} onSaveSection={onSaveSection} onDeleteSection={onDeleteSection} />
        </>
      ) : (
        <p className="mt-2 text-sm text-gray-400">Nu există program publicat pentru această zi.</p>
      )}
    </div>
  );
}