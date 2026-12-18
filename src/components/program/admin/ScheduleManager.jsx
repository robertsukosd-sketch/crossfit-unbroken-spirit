import React, { useCallback, useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import DayEditor from './DayEditor';
import WordImport from './WordImport';
import WeekCalendar from './WeekCalendar';
import SelectedDayProgram from './SelectedDayProgram';
import { todayISO } from '@/lib/programUtils';

export default function ScheduleManager({ programs }) {
  const [programId, setProgramId] = useState(programs[0]?.id || '');
  const [days, setDays] = useState([]);
  const [loading, setLoading] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [selectedDate, setSelectedDate] = useState(todayISO());

  const selectedDay = days.find((day) => day.date === selectedDate) || null;

  useEffect(() => {
    if (!programId && programs.length > 0) setProgramId(programs[0].id);
  }, [programs, programId]);

  const loadDays = useCallback(async (pid) => {
    if (!pid) {
      setDays([]);
      return;
    }
    setLoading(true);
    try {
      const res = await base44.entities.ProgramDay.filter(
        { program_id: pid },
        { sort: 'date', limit: 400 }
      );
      setDays(res.items || []);
    } catch (e) {
      setError(e.message || 'Nu am putut încărca zilele.');
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    setError('');
    setEditing(null);
    loadDays(programId);
  }, [programId, loadDays]);

  const saveDay = async (draft) => {
    setSaving(true);
    setError('');
    try {
      const payload = {
        program_id: programId,
        date: draft.date,
        notes: (draft.notes || '').trim(),
        sections: draft.sections
          .map((section) => ({
            title: (section.title || '').trim(),
            content: section.content || '',
            youtube_links: (section.youtube_links || [])
              .filter((link) => link.url && link.url.trim())
              .map((link) => ({ label: (link.label || '').trim(), url: link.url.trim() })),
          }))
          .filter((section) => section.title || section.content || section.youtube_links.length),
      };
      if (draft.id) {
        await base44.entities.ProgramDay.update(draft.id, payload);
      } else {
        await base44.entities.ProgramDay.create(payload);
      }
      setEditing(null);
      await loadDays(programId);
    } catch (e) {
      setError(e.message || 'Nu am putut salva ziua.');
    }
    setSaving(false);
  };

  const removeDay = async (day) => {
    if (!window.confirm(`Ștergi ziua din ${day.date}?`)) return;
    setError('');
    try {
      await base44.entities.ProgramDay.delete(day.id);
      await loadDays(programId);
    } catch (e) {
      setError(e.message || 'Nu am putut șterge ziua.');
    }
  };

  if (programs.length === 0) {
    return (
      <p className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200">
        Creează mai întâi un program în tabul „Programe”.
      </p>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <label className="text-xs font-bold uppercase tracking-wide text-gray-400">Program</label>
          {programs.map((program) => (
            <button
              key={program.id}
              type="button"
              onClick={() => setProgramId(program.id)}
              className={`rounded-full px-4 py-2 text-sm font-bold transition ${
                programId === program.id
                  ? 'bg-blue-600 text-white'
                  : 'border border-zinc-700 text-gray-200 hover:border-blue-500 hover:text-sky-300'
              }`}
            >
              {program.name}
              {program.is_active ? '' : ' (inactiv)'}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() =>
            setEditing({ program_id: programId, date: todayISO(), notes: '', sections: [] })
          }
          className="inline-flex items-center gap-2 rounded-full bg-blue-600 px-4 py-2 text-sm font-bold text-white hover:bg-blue-500"
        >
          <Plus className="h-4 w-4" />
          Adaugă zi manual
        </button>
      </div>

      {editing && (
        <DayEditor
          key={editing.id || `new-${editing.date}`}
          initial={editing}
          saving={saving}
          onSave={saveDay}
          onCancel={() => setEditing(null)}
        />
      )}

      <WordImport programId={programId} onImported={() => loadDays(programId)} />

      <WeekCalendar days={days} selectedDate={selectedDate} onSelect={setSelectedDate} />
      <SelectedDayProgram
        date={selectedDate}
        day={selectedDay}
        onAdd={() =>
          setEditing({ program_id: programId, date: selectedDate, notes: '', sections: [] })
        }
        onEdit={setEditing}
        onDelete={removeDay}
      />

      {loading && <p className="text-sm text-gray-400">Se încarcă...</p>}
      {error && <p className="text-sm text-red-400">{error}</p>}
    </div>
  );
}