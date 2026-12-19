import React, { useState } from 'react';
import { Pencil, Check, X, ChevronDown } from 'lucide-react';
import moment from 'moment';
import { base44 } from '@/api/base44Client';
import { formatMax, formatMaxInput, parseMax } from '@/lib/maxes';

const UNIT_LABEL = { kg: 'kg', reps: 'reps', time: '' };

/** One movement row: value with edit button, then save/cancel after editing. */
export default function MaxRow({ item, unit, existing, user, onSaved }) {
  const [editing, setEditing] = useState(false);
  const [showDetail, setShowDetail] = useState(false);
  const [value, setValue] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const startEdit = () => {
    setValue(existing ? formatMaxInput(existing.value, unit) : '');
    setEditing(true);
    setError('');
  };

  const save = async () => {
    const raw = value.trim();
    if (!raw) {
      setError('Enter a value.');
      return;
    }
    const parsed = parseMax(raw, unit);
    if (parsed.error) {
      setError(parsed.error);
      return;
    }
    setSaving(true);
    setError('');
    try {
      if (existing) {
        if (existing.value !== parsed.value) {
          await base44.entities.MemberMax.update(existing.id, { value: parsed.value });
        }
      } else {
        await base44.entities.MemberMax.create({
          user_id: user.id,
          user_name: user.full_name || user.email || '',
          movement: item.key,
          value: parsed.value,
        });
      }
      if (onSaved) await onSaved();
      setEditing(false);
    } catch (e) {
      setError(e.message || 'Could not save.');
    }
    setSaving(false);
  };

  const modifiedAt = existing?.updated_date || existing?.created_date;

  return (
    <div className="py-2.5">
      <div className="flex items-center justify-between gap-3">
        {item.movements?.length > 0 ? (
          <button
            type="button"
            onClick={() => setShowDetail((v) => !v)}
            aria-expanded={showDetail}
            className="flex min-w-0 items-center gap-1.5 text-left text-sm text-gray-200 transition hover:text-sky-300"
          >
            <span className="truncate">{item.label}</span>
            <ChevronDown
              className={`h-3.5 w-3.5 flex-shrink-0 text-gray-400 transition ${
                showDetail ? 'rotate-180' : ''
              }`}
            />
          </button>
        ) : (
          <span className="text-sm text-gray-200">{item.label}</span>
        )}

        {editing ? (
          <div className="flex items-center gap-1.5">
            <input
              value={value}
              onChange={(e) => setValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') save();
                if (e.key === 'Escape') {
                  setEditing(false);
                  setError('');
                }
              }}
              autoFocus
              disabled={saving}
              inputMode={unit === 'time' ? 'text' : 'decimal'}
              placeholder={unit === 'time' ? 'mm:ss' : unit}
              aria-label={item.label}
              className="w-24 rounded-lg border border-zinc-700 bg-black px-2 py-1.5 text-right text-sm text-white placeholder:text-gray-600 focus:border-blue-500 focus:outline-none disabled:opacity-50"
            />
            <button
              type="button"
              onClick={save}
              disabled={saving}
              className="inline-flex items-center gap-1 rounded-full bg-blue-600 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-blue-500 disabled:opacity-50"
            >
              <Check className="h-3.5 w-3.5" />
              {saving ? 'Saving...' : 'Save'}
            </button>
            <button
              type="button"
              onClick={() => {
                setEditing(false);
                setError('');
              }}
              disabled={saving}
              aria-label="Cancel"
              className="rounded-full border border-zinc-700 p-1.5 text-gray-300 hover:border-zinc-500"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <span className={`text-sm font-bold ${existing ? 'text-white' : 'text-gray-500'}`}>
              {existing ? formatMax(existing.value, unit) : '—'}
            </span>
            <button
              type="button"
              onClick={startEdit}
              aria-label={`Edit ${item.label}`}
              className="rounded-full border border-zinc-700 p-1.5 text-gray-300 hover:border-blue-500 hover:text-sky-300"
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      {showDetail && item.movements?.length > 0 && (
        <div className="mt-2 rounded-xl border border-zinc-800 bg-black/40 p-3 text-xs leading-5 text-gray-300">
          {item.target && <p className="mb-2 font-bold text-sky-300">Target: {item.target}</p>}
          <ul className="space-y-1">
            {item.movements.map((movement, index) => (
              <li key={index}>{movement}</li>
            ))}
          </ul>
        </div>
      )}

      {error ? (
        <p className="mt-1 text-right text-[11px] text-red-400">{error}</p>
      ) : (
        modifiedAt && (
          <p className="mt-1 text-right text-[11px] text-gray-500">
            Updated: {moment(modifiedAt).format('DD.MM.YYYY HH:mm')}
          </p>
        )
      )}
    </div>
  );
}