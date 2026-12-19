import React, { useCallback, useEffect, useState } from 'react';
import { Check, X, Info, Mail } from 'lucide-react';
import { base44 } from '@/api/base44Client';

const toItems = (res) => (Array.isArray(res) ? res : res?.items || []);

/** Admin review of members' requests to change their login email. */
export default function EmailChangeRequests({ onChanged }) {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');

  const load = useCallback(async () => {
    const res = await base44.entities.EmailChangeRequest.filter(
      { status: 'pending' },
      { sort: '-created_date', limit: 50 }
    );
    setRequests(toItems(res));
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        await load();
      } catch (e) {
        if (active) setError(e.message || 'Could not load email change requests.');
      }
      if (active) setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [load]);

  const process = async (request, action) => {
    setBusyId(request.id);
    setError('');
    try {
      await base44.functions.invoke('processEmailChange', {
        request_id: request.id,
        action,
      });
      await load();
      if (onChanged) await onChanged();
    } catch (e) {
      setError(e?.response?.data?.error || e.message || 'Could not process the request.');
    }
    setBusyId('');
  };

  return (
    <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
      <div className="mb-3 flex items-center gap-2">
        <Mail className="h-5 w-5 flex-shrink-0 text-sky-400" />
        <h3 className="text-lg font-black">Email change requests ({requests.length})</h3>
        <span
          title="Approving creates a new account with the requested email, moves the member's program, results and benchmarks to it, and emails the new login details. The old account is removed."
          aria-label="Approving creates a new account with the requested email, moves the member's program, results and benchmarks to it, and emails the new login details. The old account is removed."
          className="inline-flex text-gray-400"
        >
          <Info className="h-4 w-4" />
        </span>
      </div>
      {loading && <p className="text-sm text-gray-400">Loading...</p>}
      {error && <p className="mb-3 text-sm text-red-400">{error}</p>}
      <div className="space-y-3">
        {requests.map((request) => (
          <div
            key={request.id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4"
          >
            <div>
              <p className="font-bold text-white">{request.user_name || request.old_email}</p>
              <p className="text-sm text-gray-400">
                {request.old_email} → <span className="text-sky-300">{request.new_email}</span>
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => process(request, 'approve')}
                disabled={busyId === request.id}
                className="inline-flex items-center gap-1.5 rounded-full bg-blue-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-500 disabled:opacity-50"
              >
                <Check className="h-3.5 w-3.5" />
                Approve
              </button>
              <button
                type="button"
                onClick={() => process(request, 'reject')}
                disabled={busyId === request.id}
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
  );
}