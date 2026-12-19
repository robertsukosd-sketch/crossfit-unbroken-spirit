import React, { useEffect, useState } from 'react';
import moment from 'moment';
import { base44 } from '@/api/base44Client';
import { formatMaxInput, parseMax } from '@/lib/maxes';

const UNIT_LABEL = { kg: 'kg', reps: 'reps', time: '' };

/** One movement row with an always-editable value and last modified date. */
export default function MaxRow({ item, unit, existing, user, onSaved }) {
  const previous = existing ? formatMaxInput(existing.value, unit) : '';
  const [value, setValue] = useState(previous);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setValue(existing ? formatMaxInput(existing.value, unit) : '');
  }, [existing?.id, existing?.value, unit]);

  const commit = async () => {
    const raw = value.trim();
    if (raw === previous) {
      setError('');
      return;
    }
    if (!raw) {
      setValue(previous);
      setError('');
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
        await base44.entities.MemberMax.update(existing.id, { value: parsed.value });
      } else {
        await base44.entities.MemberMax.create({
          user_id: user.id,
          user_name: user.full_name || user.email || '',
          movement: item.key,
          value: parsed.value,
        });
      }
      if (onSaved) await onSaved();
    } catch (e) {
      setError(e.message || 'Nu am putut salva.');
    }
    setSaving(false);
  };

  const modifiedAt = existing?.updated_date || existing?.created_date;

  return (
    <div className="py-2.5">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm text-gray-200">{item.label}</span>
        <div className="flex items-center gap-2">
          <input
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onBlur={commit}
            onKeyDown={(e) => {
              if (e.key === 'Enter') e.currentTarget.blur();
              if (e.key === 'Escape') {
                setValue(previous);
                setError('');
              }
            }}
            disabled={saving}
            inputMode={unit === 'time' ? 'text' : 'decimal'}
            placeholder={unit === 'time' ? 'mm:ss' : unit}
            aria-label={item.label}
            className="w-24 rounded-lg border border-zinc-700 bg-black px-2 py-1.5 text-right text-sm text-white placeholder:text-gray-600 focus:border-blue-500 focus:outline-none disabled:opacity-50"
          />
          <span className="w-8 text-xs font-bold uppercase text-gray-500">
            {UNIT_LABEL[unit] || ''}
          </span>
        </div>
      </div>
      {error ? (
        <p className="mt-1 text-right text-[11px] text-red-400">{error}</p>
      ) : (
        modifiedAt && (
          <p className="mt-1 text-right text-[11px] text-gray-500">
            Modificat: {moment(modifiedAt).format('DD.MM.YYYY HH:mm')}
          </p>
        )
      )}
    </div>
  );
}