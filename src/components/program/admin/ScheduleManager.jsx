import React, { useCallback, useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import DayEditor from './DayEditor';
import ResultsCalendar from '@/components/program/ResultsCalendar';
import SelectedDayProgram from './SelectedDayProgram';
import { todayISO } from '@/lib/programUtils';

const normSection = (section) => ({
  title: (section?.title || '').trim(),
  content: section?.content || '',
});

/** Section indexes for results whose section was deleted are moved past this base. */
const DELETED_SECTION_BASE = 10000;

/**
 * Keeps member results attached to the right section after sections are
 * added, removed or reordered inside a program day. Results of a removed
 * section are kept and marked as belonging to a deleted section.
 */
async function syncResultsAfterSectionsChange(dayId, prevSections, nextSections, inPlaceIndex = null) {
  const page = await base44.entities.ProgramResult.filter({ day_id: dayId }, { limit: 500 });
  const items = page.items || [];
  if (!items.length) return;

  const used = new Set();
  const mapping = new Map();
  // A section edited in place keeps its position, even when title or content changed.
  if (inPlaceIndex !== null && inPlaceIndex >= 0 && inPlaceIndex < nextSections.length) {
    used.add(inPlaceIndex);
    mapping.set(inPlaceIndex, inPlaceIndex);
  }
  prevSections.forEach((prev, index) => {
    if (mapping.has(index)) return;
    const p = normSection(prev);
    let target = nextSections.findIndex(
      (s, j) => !used.has(j) && normSection(s).title === p.title && normSection(s).content === p.content
    );
    if (target < 0) {
      target = nextSections.findIndex((s, j) => !used.has(j) && normSection(s).title === p.title);
    }
    if (target >= 0) {
      used.add(target);
      mapping.set(index, target);
    }
  });

  const updates = [];
  for (const record of items) {
    if (record.section_deleted) continue;
    const target = mapping.get(record.section_index);
    if (target === undefined) {
      const prev = prevSections[record.section_index];
      updates.push({
        id: record.id,
        section_index: DELETED_SECTION_BASE + record.section_index,
        section_title: normSection(prev).title || record.section_title || '',
        section_deleted: true,
      });
      continue;
    }
    const title = normSection(nextSections[target]).title;
    if (target !== record.section_index || title !== (record.section_title || '')) {
      updates.push({ id: record.id, section_index: target, section_title: title });
    }
  }
  if (updates.length) await base44.entities.ProgramResult.bulkUpdate(updates);
}

const pickDefaultProgramId = (list, preferredId) =>
  (list.find((p) => p.id === preferredId) || list.find((p) => p.is_active) || list[0])?.id || '';

export default function ScheduleManager({ programs, defaultProgramId = '' }) {
  const [programId, setProgramId] = useState(() =>
    pickDefaultProgramId(programs, defaultProgramId)
  );
  const [days, setDays] = useState([]);
  const [loading, setLoading] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [selectedDate, setSelectedDate] = useState(todayISO());

  const selectedDay = days.find((day) => day.date === selectedDate) || null;

  useEffect(() => {
    if (!programId && programs.length > 0) {
      setProgramId(pickDefaultProgramId(programs, defaultProgramId));
    }
  }, [programs, programId, defaultProgramId]);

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
      const duplicate = days.find(
        (day) => day.date === draft.date && day.program_id === programId && day.id !== draft.id
      );
      if (duplicate) {
        setError(`Există deja o zi publicată pentru data ${draft.date}. Editează ziua existentă.`);
        setSaving(false);
        return;
      }
      const sections = draft.sections
        .map((section) => ({
          title: (section.title || '').trim(),
          content: section.content || '',
          youtube_links: (section.youtube_links || [])
            .filter((link) => link.url && link.url.trim())
            .map((link) => ({ label: (link.label || '').trim(), url: link.url.trim() })),
        }))
        .filter((section) => section.title || section.content || section.youtube_links.length);
      const payload = {
        program_id: programId,
        date: draft.date,
        title: (draft.title || '').trim(),
        notes: (draft.notes || '').trim(),
        sections,
      };
      const prevDay = draft.id ? days.find((day) => day.id === draft.id) : null;
      if (draft.id) {
        await base44.entities.ProgramDay.update(draft.id, payload);
        await syncResultsAfterSectionsChange(draft.id, prevDay?.sections || [], sections);
      } else {
        await base44.entities.ProgramDay.create(payload);
      }
      setEditing(null);
      setSelectedDate(draft.date);
      await loadDays(programId);
    } catch (e) {
      setError(e.message || 'Nu am putut salva ziua.');
    }
    setSaving(false);
  };

  const saveSection = async (day, index, sectionData) => {
    setError('');
    try {
      const prevSections = day.sections || [];
      const sections = prevSections.map((section, i) =>
        i === index ? sectionData : section
      );
      await base44.entities.ProgramDay.update(day.id, { sections });
      await syncResultsAfterSectionsChange(day.id, prevSections, sections, index);
      await loadDays(programId);
      return true;
    } catch (e) {
      setError(e.message || 'Nu am putut salva secțiunea.');
      return false;
    }
  };

  const deleteSection = async (day, index) => {
    if (!window.confirm('Ștergi această secțiune din program? Rezultatele membrilor rămân păstrate.')) return;
    setError('');
    try {
      const prevSections = day.sections || [];
      const sections = prevSections.filter((_, i) => i !== index);
      await base44.entities.ProgramDay.update(day.id, { sections });
      await syncResultsAfterSectionsChange(day.id, prevSections, sections);
      await loadDays(programId);
    } catch (e) {
      setError(e.message || 'Nu am putut șterge secțiunea.');
    }
  };

  const removeDay = async (day) => {
    if (!window.confirm(`Ștergi ziua din ${day.date}? Rezultatele membrilor pentru această zi rămân păstrate.`)) return;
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
            setEditing({ program_id: programId, date: todayISO(), title: '', notes: '', sections: [] })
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

      <ResultsCalendar
        dates={days.map((day) => day.date)}
        selectedDate={selectedDate}
        onSelect={setSelectedDate}
        monthPicker
        title="Calendar zile"
        hint="Alege o zi din calendar sau navighează între săptămâni. Punctul albastru marchează zilele cu program publicat."
      />
      <SelectedDayProgram
        date={selectedDate}
        day={selectedDay}
        onAdd={() =>
          setEditing({ program_id: programId, date: selectedDate, title: '', notes: '', sections: [] })
        }
        onEdit={setEditing}
        onDelete={removeDay}
        onSaveSection={(index, data) => saveSection(selectedDay, index, data)}
        onDeleteSection={(index) => deleteSection(selectedDay, index)}
      />

      {loading && <p className="text-sm text-gray-400">Se încarcă...</p>}
      {error && <p className="text-sm text-red-400">{error}</p>}
    </div>
  );
}