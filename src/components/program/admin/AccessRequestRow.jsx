import React, { useEffect, useState } from 'react';
import { Check, X, Ban } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { addCalendarMonth } from '@/lib/membership';

const STATUS_STYLES = {
  pending: 'bg-amber-500/20 text-amber-300',
  approved: 'bg-emerald-500/20 text-emerald-300',
  rejected: 'bg-zinc-700 text-zinc-300',
};

const STATUS_LABELS = {
  pending: 'În așteptare',
  approved: 'Aprobat',
  rejected: 'Respins',
};

export default function AccessRequestRow({ request, programs, onChanged }) {
  const [programId, setProgramId] = useState(request.program_id || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const selectablePrograms = programs.filter((p) => p.is_active || p.id === programId);

  useEffect(() => {
    if (programId || programs.length === 0) return;
    const firstActive = programs.find((p) => p.is_active) || programs[0];
    setProgramId(firstActive.id);
  }, [programs, programId]);

  const update = async (data) => {
    setBusy(true);
    setError('');
    try {
      await base44.entities.AccessRequest.update(request.id, data);
      await onChanged();
    } catch (e) {
      setError(e.message || 'Nu am putut salva.');
    }
    setBusy(false);
  };

  const approve = () => {
    if (!programId) {
      setError('Alege un program mai întâi.');
      return;
    }
    const today = new Date().toISOString().slice(0, 10);
    update({
      status: 'approved',
      program_id: programId,
      approved_date: today,
      next_payment_date: addCalendarMonth(today),
    });
  };

  const changeProgram = async (value) => {
    setProgramId(value);
    await update({ program_id: value });
  };

  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-bold text-white">{request.user_name || request.user_email}</p>
          <p className="text-sm text-gray-400">{request.user_email}</p>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-gray-500">
            <span className={`rounded-full px-2 py-0.5 font-bold ${STATUS_STYLES[request.status]}`}>
              {STATUS_LABELS[request.status]}
            </span>
            {request.invite_label && <span>Invitație: {request.invite_label}</span>}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={programId}
            onChange={(e) => (request.status === 'approved' ? changeProgram(e.target.value) : setProgramId(e.target.value))}
            disabled={busy}
            className="rounded-xl border border-zinc-700 bg-black px-3 py-2 text-xs text-white focus:border-blue-500 focus:outline-none"
          >
            <option value="">Alege program</option>
            {selectablePrograms.map((program) => (
              <option key={program.id} value={program.id}>
                {program.name}
              </option>
            ))}
          </select>

          {request.status !== 'approved' && (
            <button
              type="button"
              onClick={approve}
              disabled={busy}
              className="inline-flex items-center gap-1.5 rounded-full bg-blue-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-500 disabled:opacity-50"
            >
              <Check className="h-3.5 w-3.5" />
              Aprobă
            </button>
          )}
          {request.status !== 'rejected' && (
            <button
              type="button"
              onClick={() => update({ status: 'rejected' })}
              disabled={busy}
              className="inline-flex items-center gap-1.5 rounded-full border border-red-500/40 px-3 py-1.5 text-xs font-bold text-red-300 hover:bg-red-500/10 disabled:opacity-50"
            >
              {request.status === 'approved' ? <Ban className="h-3.5 w-3.5" /> : <X className="h-3.5 w-3.5" />}
              {request.status === 'approved' ? 'Retrage accesul' : 'Respinge'}
            </button>
          )}
        </div>
      </div>
      {error && <p className="mt-2 text-xs text-red-400">{error}</p>}
    </div>
  );
}