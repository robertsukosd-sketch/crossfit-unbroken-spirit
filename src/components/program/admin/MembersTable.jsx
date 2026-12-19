import React, { useEffect, useMemo, useState } from 'react';
import { Pencil, Check, X, Ban } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { addCalendarMonth, formatMembershipDate, membershipEnd } from '@/lib/membership';

const toItems = (res) => (Array.isArray(res) ? res : res?.items || []);
const sliceDate = (value) => String(value || '').slice(0, 10);

/** Admin table of approved members with editable membership dates. */
export default function MembersTable({ requests, programs, onChanged }) {
  const [createdMap, setCreatedMap] = useState({});
  const [editingId, setEditingId] = useState('');
  const [draft, setDraft] = useState({ approved_date: '', next_payment_date: '' });
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    base44.entities.User.list()
      .then((res) => {
        const map = {};
        toItems(res).forEach((u) => {
          map[(u.email || '').trim().toLowerCase()] = u.created_date || '';
        });
        if (active) setCreatedMap(map);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const rows = useMemo(
    () =>
      [...requests].sort((a, b) =>
        (a.user_name || a.user_email || '').localeCompare(b.user_name || b.user_email || '', 'ro')
      ),
    [requests]
  );

  const update = async (id, data) => {
    setBusyId(id);
    setError('');
    try {
      await base44.entities.AccessRequest.update(id, data);
      await onChanged();
      setBusyId('');
      return true;
    } catch (e) {
      setError(e.message || 'Nu am putut salva.');
      setBusyId('');
      return false;
    }
  };

  const startEdit = (request) => {
    setEditingId(request.id);
    setError('');
    setDraft({
      approved_date: sliceDate(request.approved_date),
      next_payment_date: membershipEnd(request),
    });
  };

  const saveEdit = async (request) => {
    const ok = await update(request.id, {
      approved_date: draft.approved_date,
      next_payment_date: draft.next_payment_date,
    });
    if (ok) setEditingId('');
  };

  const revoke = async (request) => {
    const label = request.user_name || request.user_email;
    if (!window.confirm(`Retragi accesul pentru ${label}?`)) return;
    await update(request.id, { status: 'rejected', program_id: '' });
  };

  if (rows.length === 0) {
    return <p className="text-sm text-gray-400">Niciun membru aprobat încă.</p>;
  }

  return (
    <div>
      {error && <p className="mb-2 text-sm text-red-400">{error}</p>}
      <div className="overflow-x-auto rounded-2xl border border-zinc-800">
        <table className="w-full min-w-[900px] border-collapse text-sm">
          <thead>
            <tr className="bg-zinc-900/80 text-left">
              {[
                'Membru',
                'Email',
                'Cont creat',
                'Program',
                'Început programare',
                'Valabil până la',
                'Următoarea plată',
                '',
              ].map((label) => (
                <th
                  key={label}
                  className="px-3 py-2.5 text-xs font-bold uppercase tracking-wide text-sky-300"
                >
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((request) => {
              const editing = editingId === request.id;
              const created = createdMap[(request.user_email || '').trim().toLowerCase()];
              const validity = addCalendarMonth(request.approved_date);
              return (
                <tr key={request.id} className="border-t border-zinc-800 align-middle">
                  <td className="px-3 py-3 font-bold text-white">
                    {request.user_name || request.user_email || '—'}
                  </td>
                  <td className="px-3 py-3 text-gray-300">{request.user_email || '—'}</td>
                  <td className="px-3 py-3 text-gray-300">{formatMembershipDate(created)}</td>
                  <td className="px-3 py-3">
                    <select
                      value={request.program_id || ''}
                      onChange={(e) => update(request.id, { program_id: e.target.value })}
                      disabled={busyId === request.id}
                      className="rounded-lg border border-zinc-700 bg-black px-2 py-1.5 text-xs text-white focus:border-blue-500 focus:outline-none"
                    >
                      <option value="">Fără program</option>
                      {programs
                        .filter((p) => p.is_active || p.id === request.program_id)
                        .map((program) => (
                          <option key={program.id} value={program.id}>
                            {program.name}
                          </option>
                        ))}
                    </select>
                  </td>
                  <td className="px-3 py-3 text-gray-200">
                    {editing ? (
                      <input
                        type="date"
                        value={draft.approved_date}
                        onChange={(e) =>
                          setDraft((prev) => ({ ...prev, approved_date: e.target.value }))
                        }
                        className="rounded-lg border border-zinc-700 bg-black px-2 py-1.5 text-xs text-white focus:border-blue-500 focus:outline-none"
                      />
                    ) : (
                      formatMembershipDate(request.approved_date)
                    )}
                  </td>
                  <td className="px-3 py-3 text-gray-200">{formatMembershipDate(validity)}</td>
                  <td className="px-3 py-3 text-gray-200">
                    {editing ? (
                      <input
                        type="date"
                        value={draft.next_payment_date}
                        onChange={(e) =>
                          setDraft((prev) => ({ ...prev, next_payment_date: e.target.value }))
                        }
                        className="rounded-lg border border-zinc-700 bg-black px-2 py-1.5 text-xs text-white focus:border-blue-500 focus:outline-none"
                      />
                    ) : (
                      formatMembershipDate(membershipEnd(request))
                    )}
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex items-center justify-end gap-1.5">
                      {editing ? (
                        <>
                          <button
                            type="button"
                            onClick={() => saveEdit(request)}
                            disabled={busyId === request.id}
                            aria-label="Salvează datele"
                            title="Salvează"
                            className="rounded-full bg-blue-600 p-2 text-white hover:bg-blue-500 disabled:opacity-50"
                          >
                            <Check className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId('')}
                            aria-label="Anulează"
                            title="Anulează"
                            className="rounded-full border border-zinc-700 p-2 text-gray-300 hover:border-zinc-500"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => startEdit(request)}
                            disabled={busyId === request.id}
                            aria-label="Editează datele"
                            title="Editează datele"
                            className="rounded-full border border-zinc-700 p-2 text-gray-300 hover:border-blue-500 hover:text-sky-300 disabled:opacity-50"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => revoke(request)}
                            disabled={busyId === request.id}
                            aria-label="Retrage accesul"
                            title="Retrage accesul"
                            className="rounded-full border border-red-500/40 p-2 text-red-300 hover:bg-red-500/10 disabled:opacity-50"
                          >
                            <Ban className="h-3.5 w-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}