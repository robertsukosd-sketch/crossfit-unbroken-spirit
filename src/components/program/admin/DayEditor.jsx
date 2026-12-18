import React, { useState } from 'react';
import { Plus, Trash2, X, Link2, Upload, Info } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { isYouTubeUrl } from '@/lib/youtube';
import { dateFromFilename } from '@/lib/programUtils';
import DatePickerField from './DatePickerField';
import YouTubePreview from '@/components/program/YouTubePreview';

let keySeed = 0;
const nextKey = () => `k${Date.now()}-${keySeed++}`;

function normalizeSections(sections) {
  const list = (sections || []).map((section) => ({
    key: nextKey(),
    title: section.title || '',
    content: section.content || '',
    youtube_links: (section.youtube_links || []).map((link) => ({
      key: nextKey(),
      label: link.label || '',
      url: link.url || '',
    })),
  }));
  return list.length
    ? list
    : [{ key: nextKey(), title: '', content: '', youtube_links: [] }];
}

const inputClass =
  'w-full rounded-xl border border-zinc-700 bg-black px-3 py-2 text-sm text-white placeholder:text-zinc-500 focus:border-blue-500 focus:outline-none';

export default function DayEditor({ initial, saving, onSave, onCancel }) {
  const [date, setDate] = useState(initial?.date || '');
  const [notes, setNotes] = useState(initial?.notes || '');
  const [sections, setSections] = useState(() => normalizeSections(initial?.sections));
  const [error, setError] = useState('');
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState('');
  const [authExpired, setAuthExpired] = useState(false);

  const handleImportFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setImporting(true);
    setImportError('');
    setAuthExpired(false);
    try {
      const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file });
      const res = await base44.functions.invoke('parseProgramDocx', { file_uri });
      const data = res.data || {};
      const parsedDate = dateFromFilename(file.name);
      if (parsedDate) setDate(parsedDate);
      setSections(normalizeSections(data.sections || []));
    } catch (e) {
      const unauthorized =
        e?.response?.status === 401 || e?.status === 401 || e?.response?.data?.error === 'Unauthorized';
      setAuthExpired(unauthorized);
      setImportError(
        unauthorized
          ? 'Sesiunea ta a expirat. Autentifică-te din nou și reîncearcă.'
          : e?.response?.data?.error || e.message || 'Nu am putut citi fișierul Word.'
      );
    }
    setImporting(false);
  };

  const updateSection = (index, patch) => {
    setSections((prev) => prev.map((s, i) => (i === index ? { ...s, ...patch } : s)));
  };

  const addSection = () => {
    setSections((prev) => [...prev, { key: nextKey(), title: '', content: '', youtube_links: [] }]);
  };

  const removeSection = (index) => {
    setSections((prev) => prev.filter((_, i) => i !== index));
  };

  const addLink = (sectionIndex) => {
    setSections((prev) =>
      prev.map((s, i) =>
        i === sectionIndex
          ? { ...s, youtube_links: [...s.youtube_links, { key: nextKey(), label: '', url: '' }] }
          : s
      )
    );
  };

  const updateLink = (sectionIndex, linkIndex, patch) => {
    setSections((prev) =>
      prev.map((s, i) =>
        i === sectionIndex
          ? {
              ...s,
              youtube_links: s.youtube_links.map((l, li) => (li === linkIndex ? { ...l, ...patch } : l)),
            }
          : s
      )
    );
  };

  const removeLink = (sectionIndex, linkIndex) => {
    setSections((prev) =>
      prev.map((s, i) =>
        i === sectionIndex
          ? { ...s, youtube_links: s.youtube_links.filter((_, li) => li !== linkIndex) }
          : s
      )
    );
  };

  const handleSave = () => {
    if (!date) {
      setError('Alege data zilei.');
      return;
    }
    for (const section of sections) {
      for (const link of section.youtube_links) {
        const url = link.url.trim();
        if (url && !isYouTubeUrl(url)) {
          setError(`Linkul „${url}” nu este un link YouTube valid.`);
          return;
        }
      }
    }
    setError('');
    onSave({ id: initial?.id, date, notes, sections });
  };

  return (
    <div className="rounded-3xl border border-blue-500/30 bg-zinc-900 p-5">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-lg font-black">{initial?.id ? 'Editează ziua' : 'Adaugă zi'}</h3>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-full border border-zinc-700 p-2 text-gray-300 hover:text-white"
          aria-label="Închide editorul"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-zinc-700 px-4 py-2 text-sm font-bold text-gray-200 hover:border-blue-500 hover:text-sky-300">
          <Upload className="h-4 w-4" />
          {importing ? 'Se citește fișierul...' : 'Import din Word'}
          <input
            type="file"
            accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            className="hidden"
            onChange={handleImportFile}
            disabled={importing}
          />
        </label>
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
            className="pointer-events-none absolute left-0 top-full z-20 mt-2 w-72 max-w-[80vw] rounded-xl border border-zinc-700 bg-zinc-900 p-3 text-xs leading-5 text-gray-300 opacity-0 shadow-xl transition-opacity group-hover:opacity-100 group-focus-within:opacity-100"
          >
            Încarcă un fișier .docx pentru această zi. Fiecare titlu scris cu litere mari (CAPS) începe o
            secțiune nouă, până la următorul titlu CAPS, iar linkurile YouTube sunt extrase automat. Data se
            completează din numele fișierului, dacă are forma AAAA-LL-ZZ, și poți corecta totul înainte de salvare.
          </span>
        </span>
      </div>
      {importError && (
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <p className="text-sm text-red-400">{importError}</p>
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

      <div className="mt-4 max-w-xs">
        <label className="mb-1 block text-xs font-bold text-gray-400">Data</label>
        <DatePickerField value={date} onChange={setDate} />
      </div>

      <div className="mt-3">
        <label className="mb-1 block text-xs font-bold text-gray-400">Notițe (opțional)</label>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={2}
          className={inputClass}
        />
      </div>

      <div className="mt-5 space-y-4">
        {sections.map((section, sectionIndex) => (
          <div key={section.key} className="rounded-2xl border border-zinc-800 bg-black/40 p-4">
            <div className="flex items-center justify-between gap-2">
              <input
                value={section.title}
                onChange={(e) => updateSection(sectionIndex, { title: e.target.value })}
                placeholder="Titlu secțiune (ex. Încălzire, Forță, WOD)"
                className={`${inputClass} font-bold`}
              />
              <button
                type="button"
                onClick={() => removeSection(sectionIndex)}
                className="rounded-full border border-red-500/40 p-2 text-red-300 hover:bg-red-500/10"
                aria-label="Șterge secțiunea"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>

            <textarea
              value={section.content}
              onChange={(e) => updateSection(sectionIndex, { content: e.target.value })}
              rows={5}
              placeholder="Conținutul secțiunii"
              className={`${inputClass} mt-3`}
            />

            <div className="mt-3 space-y-2">
              {section.youtube_links.map((link, linkIndex) => (
                <div key={link.key} className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link2 className="h-4 w-4 flex-shrink-0 text-sky-400" />
                    <input
                      value={link.label}
                      onChange={(e) => updateLink(sectionIndex, linkIndex, { label: e.target.value })}
                      placeholder="Titlu video (opțional)"
                      className={`${inputClass} sm:w-48`}
                    />
                    <input
                      value={link.url}
                      onChange={(e) => updateLink(sectionIndex, linkIndex, { url: e.target.value })}
                      placeholder="Link YouTube"
                      className={`${inputClass} flex-1`}
                    />
                    <button
                      type="button"
                      onClick={() => removeLink(sectionIndex, linkIndex)}
                      className="rounded-full border border-zinc-700 p-2 text-gray-300 hover:border-red-500/50 hover:text-red-300"
                      aria-label="Șterge linkul"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  {isYouTubeUrl(link.url) && <YouTubePreview url={link.url} label={link.label} />}
                </div>
              ))}
              <button
                type="button"
                onClick={() => addLink(sectionIndex)}
                className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 px-3 py-1.5 text-xs font-bold text-gray-200 hover:border-blue-500 hover:text-sky-300"
              >
                <Plus className="h-3.5 w-3.5" />
                Link YouTube
              </button>
            </div>
          </div>
        ))}

        <button
          type="button"
          onClick={addSection}
          className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 px-4 py-2 text-sm font-bold text-gray-200 hover:border-blue-500 hover:text-sky-300"
        >
          <Plus className="h-4 w-4" />
          Adaugă secțiune
        </button>
      </div>

      {error && <p className="mt-4 text-sm text-red-400">{error}</p>}

      <div className="mt-5 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-full bg-blue-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-500 disabled:opacity-50"
        >
          {saving ? 'Se salvează...' : 'Salvează'}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-full border border-zinc-700 px-5 py-2.5 text-sm font-bold text-gray-200 hover:border-zinc-500"
        >
          Anulează
        </button>
      </div>
    </div>
  );
}