import React, { useMemo, useState } from 'react';
import { CalendarRange, Upload } from 'lucide-react';
import { startOfWeek, addDays, format } from 'date-fns';
import { enUS } from 'date-fns/locale';
import { base44 } from '@/api/base44Client';
import { formatProgramDate } from '@/lib/programUtils';
import { syncResultsAfterSectionsChange } from '@/lib/programResultsSync';

function weekLabel(monday) {
  const sunday = addDays(monday, 6);
  const range =
    monday.getMonth() === sunday.getMonth()
      ? `${format(monday, 'd')}-${format(sunday, 'd')}`
      : `${format(monday, 'd MMM', { locale: enUS })} – ${format(sunday, 'd MMM', { locale: enUS })}`;
  return `Week ${range}`;
}

function errorText(error, fallback) {
  const status = error?.response?.status ?? error?.status;
  if (status === 401 || error?.response?.data?.error === 'Unauthorized') {
    return 'Your session expired. Log in again and retry.';
  }
  return error?.response?.data?.error || error?.message || fallback;
}

export default function WeekImportPanel({ programId, days, onImported }) {
  const [weekChoice, setWeekChoice] = useState('current');
  const [parsing, setParsing] = useState(false);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [fileName, setFileName] = useState('');
  const [done, setDone] = useState('');

  const currentMonday = useMemo(() => {
    const today = new Date();
    const monday = startOfWeek(today, { weekStartsOn: 1 });
    const weekday = today.getDay();
    // On Saturday or Sunday the current week is over, so start from next week.
    return weekday === 0 || weekday === 6 ? addDays(monday, 7) : monday;
  }, []);
  const weekOptions = useMemo(
    () => [
      { id: 'current', label: weekLabel(currentMonday) },
      { id: 'next', label: weekLabel(addDays(currentMonday, 7)) },
    ],
    [currentMonday]
  );
  const monday = weekChoice === 'next' ? addDays(currentMonday, 7) : currentMonday;

  const dateForDay = (day) =>
    day.weekday !== null && day.weekday !== undefined
      ? format(addDays(monday, day.weekday), 'yyyy-MM-dd')
      : day.date;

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
      setResult({
        days: data.days || [],
        warnings: data.warnings || [],
        explicitDates: !!data.explicitDates,
      });
      setFileName(file.name);
    } catch (e) {
      setError(errorText(e, 'Could not read the Excel file.'));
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
        const date = dateForDay(day);
        const sections = (day.sections || [])
          .map((section) => ({
            title: (section.title || '').trim(),
            content: section.content || '',
            youtube_links: (section.youtube_links || [])
              .filter((link) => link.url && link.url.trim())
              .map((link) => ({ label: (link.label || '').trim(), url: link.url.trim() })),
          }))
          .filter((section) => section.title || section.content || section.youtube_links.length);
        const existing = existingByDate.get(date);
        if (existing) {
          await base44.entities.ProgramDay.update(existing.id, { sections });
          await syncResultsAfterSectionsChange(existing.id, existing.sections || [], sections);
          updated += 1;
        } else {
          await base44.entities.ProgramDay.create({
            program_id: programId,
            date,
            title: '',
            notes: '',
            sections,
          });
          created += 1;
        }
      }
      setDone(`Import complete: ${created} new days, ${updated} updated days.`);
      setResult(null);
      setFileName('');
      await onImported(dateForDay(parsedDays[0]));
    } catch (e) {
      setError(errorText(e, 'Could not save the schedule.'));
    }
    setImporting(false);
  };

  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
      <p className="flex items-center gap-2 font-bold text-white">
        <CalendarRange className="h-4 w-4 text-sky-400" />
        Import week from Excel
      </p>

      {!result?.explicitDates && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {weekOptions.map((option) => {
            const active = weekChoice === option.id;
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => setWeekChoice(option.id)}
                aria-pressed={active}
                className={`rounded-full border px-3 py-2 text-xs font-bold transition ${
                  active
                    ? 'border-blue-500 bg-blue-600 text-white'
                    : 'border-zinc-700 text-gray-300 hover:border-blue-500 hover:text-sky-300'
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      )}

      {result?.explicitDates && (
        <p className="mt-3 text-xs text-gray-400">
          Dates are read from the file. Only upcoming days are imported; past days are skipped.
        </p>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-zinc-700 px-4 py-2 text-sm font-bold text-gray-200 hover:border-blue-500 hover:text-sky-300">
          <Upload className="h-4 w-4" />
          {parsing ? 'Reading...' : 'Import .xlsx file'}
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
              No day with a date and sections was found in the file.
            </p>
          )}
          {result.days.map((day) => {
            const date = dateForDay(day);
            const exists = days.some((existing) => existing.date === date);
            return (
              <div
                key={`${day.sheet}-${date}`}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-800 bg-black/40 px-3 py-2"
              >
                <span className="text-sm font-bold text-white">{formatProgramDate(date)}</span>
                <span className="text-xs text-gray-400">
                  {day.sections.length} {day.sections.length === 1 ? 'section' : 'sections'}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                    exists ? 'bg-amber-500/20 text-amber-200' : 'bg-emerald-500/20 text-emerald-300'
                  }`}
                >
                  {exists ? 'Replaces existing day' : 'New day'}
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
                ? 'Importing...'
                : `Import ${result.days.length} ${result.days.length === 1 ? 'day' : 'days'}`}
            </button>
          )}
        </div>
      )}
    </div>
  );
}