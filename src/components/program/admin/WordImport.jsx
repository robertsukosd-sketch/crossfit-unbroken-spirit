import React, { useState } from 'react';
import { Upload, Trash2, Pencil, Info } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { dateFromFilename, formatProgramDate } from '@/lib/programUtils';
import DayEditor from './DayEditor';

export default function WordImport({ programId, onImported }) {
  const [parsing, setParsing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [parsedDays, setParsedDays] = useState([]);
  const [editingKey, setEditingKey] = useState(null);
  const [authExpired, setAuthExpired] = useState(false);

  const isUnauthorized = (e) =>
    e?.response?.status === 401 || e?.status === 401 || e?.response?.data?.error === 'Unauthorized';

  const showError = (e, fallback) => {
    if (isUnauthorized(e)) {
      setAuthExpired(true);
      setError('Sesiunea ta a expirat. Autentifică-te din nou și reîncearcă.');
      return;
    }
    setAuthExpired(false);
    setError(e?.response?.data?.error || e.message || fallback);
  };

  const handleFiles = async (event) => {
    const files = Array.from(event.target.files || []);
    event.target.value = '';
    if (!files.length) return;
    setParsing(true);
    setError('');
    setAuthExpired(false);
    try {
      const results = [];
      for (const file of files) {
        const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file });
        const res = await base44.functions.invoke('parseProgramDocx', { file_uri });
        const data = res.data || {};
        results.push({
          key: `${file.name}-${Date.now()}-${Math.random()}`,
          filename: file.name,
          date: dateFromFilename(file.name) || '',
          sections: data.sections || [],
        });
      }
      setParsedDays((prev) => [...prev, ...results]);
    } catch (e) {
      showError(e, 'Nu am putut citi fișierele Word.');
    }
    setParsing(false);
  };

  const removeDay = (key) => {
    setParsedDays((prev) => prev.filter((d) => d.key !== key));
  };

  const saveEditedDay = (key, draft) => {
    setParsedDays((prev) =>
      prev.map((d) =>
        d.key === key
          ? {
              ...d,
              date: draft.date,
              sections: draft.sections
                .map((section) => ({
                  title: (section.title || '').trim(),
                  content: section.content || '',
                  youtube_links: (section.youtube_links || [])
                    .filter((link) => link.url && link.url.trim())
                    .map((link) => ({ label: (link.label || '').trim(), url: link.url.trim() })),
                }))
                .filter((section) => section.title || section.content || section.youtube_links.length),
            }
          : d
      )
    );
    setEditingKey(null);
  };

  const saveAll = async () => {
    if (!parsedDays.length) return;
    const incomplete = parsedDays.find((d) => !d.date);
    if (incomplete) {
      setError(`Apasă Editează și alege data pentru „${incomplete.filename}”.`);
      return;
    }
    setSaving(true);
    setError('');
    setAuthExpired(false);
    try {
      await base44.entities.ProgramDay.bulkCreate(
        parsedDays.map((d) => ({
          program_id: programId,
          date: d.date,
          notes: '',
          sections: d.sections.map((s) => ({
            title: s.title || '',
            content: s.content || '',
            youtube_links: (s.youtube_links || []).map((l) => ({ url: l.url, label: l.label || '' })),
          })),
        }))
      );
      setParsedDays([]);
      await onImported();
    } catch (e) {
      showError(e, 'Nu am putut salva zilele.');
    }
    setSaving(false);
  };

  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-lg font-black">Import din Word</h3>
        <span className="group relative inline-flex">
          <button
            type="button"
            aria-label="Informații despre importul din Word"
            className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-zinc-600 text-gray-300 transition hover:border-sky-400 hover:text-sky-300"
          >
            <Info className="h-3.5 w-3.5" />
          </button>
          <span
            role="tooltip"
            className="pointer-events-none absolute right-0 top-full z-20 mt-2 w-72 max-w-[80vw] rounded-xl border border-zinc-700 bg-zinc-900 p-3 text-xs leading-5 text-gray-300 opacity-0 shadow-xl transition-opacity group-hover:opacity-100 group-focus-within:opacity-100"
          >
            Încarcă unul sau mai multe fișiere .docx, câte unul pentru fiecare zi. Fiecare titlu scris cu
            litere mari (CAPS) începe o secțiune nouă, până la următorul titlu CAPS, iar linkurile YouTube
            sunt extrase automat. Poți corecta data, titlul și orice secțiune apăsând „Editează”, înainte
            sau după import.
          </span>
        </span>
      </div>

      <label className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-full border border-zinc-700 px-4 py-2 text-sm font-bold text-gray-200 hover:border-blue-500 hover:text-sky-300">
        <Upload className="h-4 w-4" />
        {parsing ? 'Se citesc fișierele...' : 'Alege fișiere Word'}
        <input
          type="file"
          accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          multiple
          className="hidden"
          onChange={handleFiles}
          disabled={parsing}
        />
      </label>

      {error && (
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <p className="text-sm text-red-400">{error}</p>
          {authExpired && (
            <button
              type="button"
              onClick={() => base44.auth.redirectToLogin(window.location.href)}
              className="rounded-full bg-blue-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-blue-500"
            >
              Autentifică-te din nou
            </button>
          )}
        </div>
      )}

      {parsedDays.length > 0 && (
        <div className="mt-5 space-y-4">
          {parsedDays.map((day) => (
            <div key={day.key} className="rounded-2xl border border-zinc-800 bg-black/40 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-bold text-white">{day.filename}</p>
                <div className="flex items-center gap-2">
                  {editingKey !== day.key && (
                    <button
                      type="button"
                      onClick={() => setEditingKey(day.key)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 px-3 py-1.5 text-xs font-bold text-gray-200 hover:border-blue-500 hover:text-sky-300"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Editează
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => removeDay(day.key)}
                    className="rounded-full border border-red-500/40 p-2 text-red-300 hover:bg-red-500/10"
                    aria-label="Elimină fișierul"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {editingKey === day.key ? (
                <div className="mt-3">
                  <DayEditor
                    initial={day}
                    saving={false}
                    onSave={(draft) => saveEditedDay(day.key, draft)}
                    onCancel={() => setEditingKey(null)}
                  />
                </div>
              ) : (
                <>
                  <div className="mt-3">
                    <p className="text-sm font-bold text-white">
                      {day.date ? formatProgramDate(day.date) : <span className="text-amber-300">Fără dată — apasă Editează</span>}
                    </p>
                  </div>
                  <div className="mt-3 space-y-2">
                    {day.sections.length === 0 && (
                      <p className="text-xs text-amber-300">Nu am găsit secțiuni în acest document.</p>
                    )}
                    {day.sections.map((section, index) => (
                      <div key={`${day.key}-${index}`} className="rounded-xl border border-zinc-800 p-3">
                        <p className="text-sm font-bold text-sky-300">{section.title || 'Fără titlu'}</p>
                        {section.content && (
                          <p className="mt-1 whitespace-pre-line text-xs leading-5 text-gray-300">
                            {section.content.slice(0, 280)}
                            {section.content.length > 280 ? '...' : ''}
                          </p>
                        )}
                        {(section.youtube_links || []).length > 0 && (
                          <p className="mt-1 text-xs text-emerald-300">
                            {section.youtube_links.length} link(uri) YouTube
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          ))}

          <button
            type="button"
            onClick={saveAll}
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-full bg-blue-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-500 disabled:opacity-50"
          >
            {saving ? 'Se salvează...' : `Importă ${parsedDays.length} zi(le) în program`}
          </button>
        </div>
      )}
    </div>
  );
}