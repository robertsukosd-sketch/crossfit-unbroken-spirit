import React, { useEffect, useState } from 'react';
import { Plus, Pencil, Check, X } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';

/** "Adaugă rezultat" for one section of a program day, with a single editable field. */
export default function SectionResult({ day, section, index, onSaved }) {
  const { user } = useAuth();
  const [record, setRecord] = useState(null);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user?.id || !day?.id) return;
    let active = true;
    (async () => {
      try {
        const page = await base44.entities.ProgramResult.filter(
          { created_by_id: user.id, day_id: day.id, section_index: index },
          { limit: 1 }
        );
        if (active) setRecord(page.items?.[0] || null);
      } catch {
        if (active) setRecord(null);
      }
    })();
    return () => {
      active = false;
    };
  }, [user?.id, day?.id, index]);

  if (!user?.id || !day?.id) return null;

  const startEdit = () => {
    setDraft(record?.result || '');
    setEditing(true);
    setError('');
  };

  const save = async () => {
    const text = draft.trim();
    if (!text) {
      setError('Scrie un rezultat.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      if (record) {
        await base44.entities.ProgramResult.update(record.id, { result: text });
        setRecord({ ...record, result: text });
      } else {
        const existingPage = await base44.entities.ProgramResult.filter(
          { created_by_id: user.id, day_id: day.id, section_index: index },
          { limit: 1 }
        );
        const existing = existingPage.items?.[0];
        if (existing) {
          await base44.entities.ProgramResult.update(existing.id, { result: text });
          setRecord({ ...existing, result: text });
        } else {
          const created = await base44.entities.ProgramResult.create({
            user_id: user.id,
            user_name: user.full_name || user.email || '',
            program_id: day.program_id,
            day_id: day.id,
            date: day.date,
            section_index: index,
            section_title: section.title || '',
            result: text,
          });
          setRecord(created);
        }
      }
      if (onSaved) onSaved();
      setEditing(false);
    } catch (e) {
      setError(e.message || 'Nu am putut salva rezultatul.');
    }
    setSaving(false);
  };

  return (
    <div className="mt-2.5 border-t border-zinc-800 pt-2.5 lg:mt-3 lg:pt-3">
      {editing ? (
        <div>
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            rows={2}
            autoFocus
            placeholder="Rezultatul tău pentru această secțiune (ex. 7:12, 120 kg)"
            className="w-full resize-y rounded-lg border border-zinc-700 bg-black px-3 py-2 text-sm text-white placeholder:text-gray-600 focus:border-blue-500 focus:outline-none"
          />
          {error && <p className="mt-1 text-xs text-red-400">{error}</p>}
          <div className="mt-2 flex items-center gap-2">
            <button
              type="button"
              onClick={save}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-full bg-blue-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-500 disabled:opacity-50"
            >
              <Check className="h-3.5 w-3.5" />
              {saving ? 'Se salvează...' : 'Salvează'}
            </button>
            <button
              type="button"
              onClick={() => {
                setEditing(false);
                setError('');
              }}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 px-3 py-1.5 text-xs font-bold text-gray-300 hover:border-zinc-500"
            >
              <X className="h-3.5 w-3.5" />
              Renunță
            </button>
          </div>
        </div>
      ) : record ? (
        <div className="flex items-start justify-between gap-2">
          <p className="whitespace-pre-line text-sm text-gray-200">
            <span className="font-bold text-sky-300">Rezultatul tău: </span>
            {record.result}
          </p>
          <button
            type="button"
            onClick={startEdit}
            aria-label="Editează rezultatul"
            className="flex-shrink-0 rounded-full border border-zinc-700 p-1.5 text-gray-300 hover:border-blue-500 hover:text-sky-300"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={startEdit}
          className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 px-3 py-1.5 text-xs font-bold text-gray-200 hover:border-blue-500 hover:text-sky-300"
        >
          <Plus className="h-3.5 w-3.5" />
          Adaugă rezultat
        </button>
      )}
    </div>
  );
}