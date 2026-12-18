import React, { useCallback, useEffect, useState } from 'react';
import { Calendar, Plus, Pencil, Trash2 } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import DayEditor from './DayEditor';
import WordImport from './WordImport';
import { formatProgramDate, todayISO } from '@/lib/programUtils';

export default function ScheduleManager({ programs }) {
  const [programId, setProgramId] = useState(programs[0]?.id || '');
  const [days, setDays] = useState([]);
  const [loading, setLoading] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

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
        <label className="text-xs font-bold uppercase tracking-wide text-gray-400">Program</label>
        <select
          value={programId}
          onChange={(e) => setProgramId(e.target.value)}
          className="rounded-xl border border-zinc-700 bg-black px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
        >
          {programs.map((program) => (
            <option key={program.id} value={program.id}>
              {program.name}
              {program.is_active ? '' : ' (inactiv)'}
            </option>
          ))}
        </select>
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
          key={editing.id || 'new'}
          initial={editing}
          saving={saving}
          onSave={saveDay}
          onCancel={() => setEditing(null)}
        />
      )}

      <WordImport programId={programId} onImported={() => loadDays(programId)} />

      {error && <p className="text-sm text-red-400">{error}</p>}

      <div className="space-y-3">
        <h3 className="flex items-center gap-2 text-lg font-black">
          <Calendar className="h-5 w-5 text-sky-400" />
          Zile publicate ({days.length})
        </h3>
        {loading && <p className="text-sm text-gray-400">Se încarcă...</p>}
        {!loading && days.length === 0 && (
          <p className="text-sm text-gray-400">Nu există zile pentru acest program.</p>
        )}
        {days.map((day) => (
          <div
            key={day.id}
            className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4"
          >
            <div className="min-w-0 flex-1">
              <p className="font-bold text-white">{formatProgramDate(day.date)}</p>
              {day.title && <p className="text-sm text-gray-400">{day.title}</p>}
              <p className="mt-1 text-xs text-gray-500">
                {(day.sections || []).length} secțiuni ·{' '}
                {(day.sections || []).reduce(
                  (total, section) => total + (section.youtube_links || []).length,
                  0
                )}{' '}
                linkuri YouTube
              </p>
              {day.notes && (
                <p className="mt-2 whitespace-pre-line text-xs leading-5 text-gray-400">{day.notes}</p>
              )}
              {(day.sections || []).length > 0 && (
                <div className="mt-3 space-y-2">
                  {day.sections.map((section, index) => (
                    <div
                      key={`${day.id}-${index}`}
                      className="rounded-xl border border-zinc-800 bg-black/40 p-3"
                    >
                      {section.title && (
                        <p className="text-sm font-bold text-sky-300">{section.title}</p>
                      )}
                      {section.content && (
                        <p className="mt-1 whitespace-pre-line text-xs leading-5 text-gray-300">
                          {section.content}
                        </p>
                      )}
                      {(section.youtube_links || []).length > 0 && (
                        <div className="mt-2 space-y-1">
                          {section.youtube_links.map((link, linkIndex) => (
                            <a
                              key={`${day.id}-${index}-${linkIndex}`}
                              href={link.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="block break-all text-xs text-emerald-300 hover:underline"
                            >
                              {link.label ? `${link.label} — ${link.url}` : link.url}
                            </a>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setEditing(day)}
                className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 px-3 py-1.5 text-xs font-bold text-gray-200 hover:border-blue-500 hover:text-sky-300"
              >
                <Pencil className="h-3.5 w-3.5" />
                Editează
              </button>
              <button
                type="button"
                onClick={() => removeDay(day)}
                className="inline-flex items-center gap-1.5 rounded-full border border-red-500/40 px-3 py-1.5 text-xs font-bold text-red-300 hover:bg-red-500/10"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Șterge
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}