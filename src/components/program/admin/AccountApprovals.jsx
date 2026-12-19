import React, { useCallback, useEffect, useState } from 'react';
import { Check, X, RotateCcw, Info, UserCheck, UserX } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { todayISO } from '@/lib/programUtils';
import { addCalendarMonth } from '@/lib/membership';

const toItems = (res) => (Array.isArray(res) ? res : res?.items || []);

export default function AccountApprovals({ onChanged }) {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');

  const load = useCallback(async () => {
    const res = await base44.entities.AccountApproval.list({ sort: '-created_date', limit: 200 });
    setRecords(Array.isArray(res) ? res : res?.items || []);
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        await load();
      } catch (e) {
        if (active) setError(e.message || 'Could not load accounts.');
      }
      if (active) setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [load]);

  const setStatus = async (record, status) => {
    setBusyId(record.id);
    setError('');
    try {
      await base44.entities.AccountApproval.update(record.id, { status });
      const email = (record.email || '').trim().toLowerCase();
      const users = toItems(await base44.entities.User.list());
      const user = users.find((u) => (u.email || '').trim().toLowerCase() === email);
      const [byEmail, byUser] = await Promise.all([
        base44.entities.AccessRequest.filter({ user_email: email }, { limit: 20 }),
        user
          ? base44.entities.AccessRequest.filter({ user_id: user.id }, { limit: 20 })
          : Promise.resolve([]),
      ]);
      const seen = new Set();
      const reqs = [...toItems(byEmail), ...toItems(byUser)].filter((r) => {
        if (seen.has(r.id)) return false;
        seen.add(r.id);
        return true;
      });
      if (status === 'approved') {
        const today = todayISO();
        const data = {
          status: 'approved',
          approved_date: today,
          next_payment_date: addCalendarMonth(today),
        };
        if (reqs[0]) {
          await base44.entities.AccessRequest.update(reqs[0].id, data);
        } else if (user) {
          await base44.entities.AccessRequest.create({
            user_id: user.id,
            user_email: email,
            user_name: record.full_name || user.full_name || email,
            invite_label: 'Account approved by an administrator',
            ...data,
          });
        }
      } else if (status === 'rejected') {
        await Promise.all(
          reqs.map((r) =>
            base44.entities.AccessRequest.update(r.id, { status: 'rejected', program_id: '' })
          )
        );
      }
      await load();
      if (onChanged) await onChanged();
    } catch (e) {
      setError(e.message || 'Could not save.');
    }
    setBusyId('');
  };

  const pending = records.filter((record) => record.status === 'pending');
  const rejected = records.filter((record) => record.status === 'rejected');

  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
        <div className="mb-3 flex items-center gap-2">
          <UserCheck className="h-5 w-5 flex-shrink-0 text-sky-400" />
          <h3 className="text-lg font-black">New accounts waiting approval ({pending.length})</h3>
          <span
            title="Anyone who signs up cannot enter the app until you approve their account here."
            aria-label="Anyone who signs up cannot enter the app until you approve their account here."
            className="inline-flex text-gray-400"
          >
            <Info className="h-4 w-4" />
          </span>
        </div>
        {loading && <p className="text-sm text-gray-400">Loading...</p>}
        {error && <p className="mb-3 text-sm text-red-400">{error}</p>}
        <div className="space-y-3">
          {pending.map((record) => (
            <div
              key={record.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4"
            >
              <div>
                <p className="font-bold text-white">{record.full_name || record.email}</p>
                <p className="text-sm text-gray-400">{record.email}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setStatus(record, 'approved')}
                  disabled={busyId === record.id}
                  className="inline-flex items-center gap-1.5 rounded-full bg-blue-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-500 disabled:opacity-50"
                >
                  <Check className="h-3.5 w-3.5" />
                  Approve
                </button>
                <button
                  type="button"
                  onClick={() => setStatus(record, 'rejected')}
                  disabled={busyId === record.id}
                  className="inline-flex items-center gap-1.5 rounded-full border border-red-500/40 px-3 py-1.5 text-xs font-bold text-red-300 hover:bg-red-500/10 disabled:opacity-50"
                >
                  <X className="h-3.5 w-3.5" />
                  Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {!loading && rejected.length > 0 && (
        <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
          <h3 className="mb-3 flex items-center gap-2 text-lg font-black">
            <UserX className="h-5 w-5 flex-shrink-0 text-sky-400" />
            Revoked / rejected access ({rejected.length})
          </h3>
          <div className="space-y-3">
            {rejected.map((record) => (
              <div
                key={record.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4"
              >
                <div>
                  <p className="font-bold text-white">{record.full_name || record.email}</p>
                  <p className="text-sm text-gray-400">{record.email}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setStatus(record, 'approved')}
                  disabled={busyId === record.id}
                  className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 px-3 py-1.5 text-xs font-bold text-gray-200 hover:border-blue-500 hover:text-sky-300 disabled:opacity-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Approve again
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}