import React, { useMemo, useState } from 'react';
import { CalendarRange, Download, Upload } from 'lucide-react';
import { startOfWeek, parseISO, isValid, format } from 'date-fns';
import { base44 } from '@/api/base44Client';
import { formatProgramDate } from '@/lib/programUtils';
import { syncResultsAfterSectionsChange } from '@/lib/programResultsSync';

function base64ToBlob(base64, type) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type });
}

function errorText(error, fallback) {
  const status = error?.response?.status ?? error?.status;
  if (status === 401 || error?.response?.data?.error === 'Unauthorized') {
    return 'Sesiunea ta a expirat. Autentifică-te din nou și reîncearcă.';
  }
  return error?.response?.data?.error || error?.message || fallback;
}

export default function WeekImportPanel({ programId, days, selectedDate, onImported }) {
  const [downloading, setDownloading] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [fileName, setFileName] = useState('');
  const [done, setDone] = useState('');

  const weekStart = useMemo(() => {
    const parsed = parseISO(selectedDate || '');
    const ref = isValid(parsed) ? parsed : new Date();
    return format(startOfWeek(ref, { weekStartsOn: 1 }), 'yyyy-MM-dd');
  }, [selectedDate]);

  const handleDownload = async () => {
    setDownloading(true);
    setError('');
    try {
      const res = await base44.functions.invoke('programWeekTemplate', { start_date: weekStart });
      const { filename, base64 } = res.data || {};
      if (!base64) throw new Error('Nu am putut genera șablonul.');
      const url = URL.createObjectURL(
        base64ToBlob(base64, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
      );
      const link = document.createElement('a');
      link.href = url;
      link.download = filename || 'sablon-programare.xlsx';
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    } catch (e) {
      setError(errorText(e, 'Nu am putut genera șablonul.'));
    }
    setDownloading(false);
  };

  const handleFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setParsing(true);
    setError('');
    setResult(null);
    setDone('');
    try {
      const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file });
      const res = await base44.functions.invoke('parseProgramWeekXlsx', { file_uri });
      const data = res.data || {};
      setResult({ days: data.days || [], warnings: data.warnings || [] });
      setFileName(file.name);
    } catch (e) {
      setError(errorText(e, 'Nu am putut citi fișierul Excel.'));
    }
    setParsing(false);
  };

  const handleImport = async () => {
    const parsedDays = result?.days || [];
    if (!parsedDays.length) return;
    setImporting(true);
    setError('');
    try {
      const existingByDate = new Map(days.map((day) => [day.date, day]));
      let created = 0;
      let updated = 0;
      for (const day of parsedDays) {
        const sections = (day.sections || [])
          .map((section) => ({
            title: (section.title || '').trim(),
            content: section.content || '',
            youtube_links: (section.youtube_links || [])
              .filter((link) => link.url && link.url.trim())
              .map((link) => ({ label: (link.label || '').trim(), url: link.url.trim() })),
          }))
          .filter((section) => section.title || section.content || section.youtube_links.length);
        const existing = existingByDate.get(day.date);
        if (existing) {
          await base44.entities.ProgramDay.update(existing.id, { sections });
          await syncResultsAfterSectionsChange(existing.id, existing.sections || [], sections);
          updated += 1;
        } else {
          await base44.entities.ProgramDay.create({
            program_id: programId,
            date: day.date,
            title: '',
            notes: '',
            sections,
          });
          created += 1;
        }
      }
      setDone(`Import finalizat: ${created} zile noi, ${updated} zile actualizate.`);
      setResult(null);
      setFileName('');
      await onImported(parsedDays[0].date);
    } catch (e) {
      setError(errorText(e, 'Nu am putut salva programarea.'));
    }
    setImporting(false);
  };

  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
      <p className="flex items-center gap-2 font-bold text-white">
        <CalendarRange className="h-4 w-4 text-sky-400" />
        Import săptămână din Excel
      </p>
      <p className="mt-1 text-xs text-gray-400">
        Descarcă șablonul pentru săptămâna selectată în calendar, completează secțiunile și încarcă fișierul.
      </p>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleDownload}
          disabled={downloading}
          className="inline-flex items-center gap-2 rounded-full border border-zinc-700 px-4 py-2 text-sm font-bold text-gray-200 hover:border-blue-500 hover:text-sky-300 disabled:opacity-50"
        >
          <Download className="h-4 w-4" />
          {downloading ? 'Se generează...' : 'Descarcă șablonul'}
        </button>
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-zinc-700 px-4 py-2 text-sm font-bold text-gray-200 hover:border-blue-500 hover:text-sky-300">
          <Upload className="h-4 w-4" />
          {parsing ? 'Se citește...' : 'Importă fișier .xlsx'}
          <input
            type="file"
            accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            className="hidden"
            onChange={handleFile}
            disabled={parsing || importing}
          />
        </label>
      </div>

      {error && <p className="mt-3 text-sm text-red-400">{error}</p>}
      {done && <p className="mt-3 text-sm text-emerald-300">{done}</p>}

      {result && (
        <div className="mt-4 space-y-2">
          {fileName && <p className="text-xs text-gray-400">{fileName}</p>}
          {result.days.length === 0 && (
            <p className="text-sm text-amber-200">
              Nu am găsit nicio zi cu dată și secțiuni în fișier.
            </p>
          )}
          {result.days.map((day) => {
            const exists = days.some((existing) => existing.date === day.date);
            return (
              <div
                key={day.date}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-800 bg-black/40 px-3 py-2"
              >
                <span className="text-sm font-bold text-white">{formatProgramDate(day.date)}</span>
                <span className="text-xs text-gray-400">
                  {day.sections.length} {day.sections.length === 1 ? 'secțiune' : 'secțiuni'}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                    exists ? 'bg-amber-500/20 text-amber-200' : 'bg-emerald-500/20 text-emerald-300'
                  }`}
                >
                  {exists ? 'Înlocuiește ziua existentă' : 'Zi nouă'}
                </span>
              </div>
            );
          })}
          {result.warnings.map((warning, index) => (
            <p key={index} className="text-xs text-amber-200">
              {warning}
            </p>
          ))}
          {result.days.length > 0 && (
            <button
              type="button"
              onClick={handleImport}
              disabled={importing}
              className="mt-2 inline-flex items-center gap-2 rounded-full bg-blue-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-500 disabled:opacity-50"
            >
              {importing
                ? 'Se importă...'
                : `Importă ${result.days.length} ${result.days.length === 1 ? 'zi' : 'zile'}`}
            </button>
          )}
        </div>
      )}
    </div>
  );
}