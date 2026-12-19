import React, { useCallback, useEffect, useState } from 'react';
import { Check, X, Ban, RotateCcw, Send } from 'lucide-react';
import { format, parseISO, isValid } from 'date-fns';
import { ro } from 'date-fns/locale';
import { base44 } from '@/api/base44Client';

function formatSentDate(value) {
  if (!value) return '';
  const parsed = parseISO(value);
  if (!isValid(parsed)) return value;
  return format(parsed, 'd MMM yyyy, HH:mm', { locale: ro });
}

export default function AccountApprovals() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');
  const [sendingId, setSendingId] = useState('');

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
        if (active) setError(e.message || 'Nu am putut încărca conturile.');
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
      await load();
    } catch (e) {
      setError(e.message || 'Nu am putut salva.');
    }
    setBusyId('');
  };

  const revoke = async (record) => {
    if (!window.confirm(`Revoci accesul pentru ${record.email}?`)) return;
    setBusyId(record.id);
    setError('');
    try {
      const users = await base44.entities.User.list();
      const list = Array.isArray(users) ? users : users?.items || [];
      const match = list.find((u) => (u.email || '').toLowerCase() === record.email);
      if (match?.role === 'admin') {
        setError('Nu poți revoca accesul unui administrator.');
        setBusyId('');
        return;
      }
      await base44.entities.AccountApproval.update(record.id, { status: 'rejected' });
      const reqRes = await base44.entities.AccessRequest.filter(
        { user_email: record.email },
        { limit: 20 }
      );
      const reqs = Array.isArray(reqRes) ? reqRes : reqRes?.items || [];
      await Promise.all(
        reqs.map((request) =>
          base44.entities.AccessRequest.update(request.id, { status: 'rejected', program_id: '' })
        )
      );
      await load();
    } catch (e) {
      setError(e.message || 'Nu am putut revoca accesul.');
    }
    setBusyId('');
  };

  const sendCredentials = async (record) => {
    setSendingId(record.id);
    setError('');
    try {
      await base44.functions.invoke('sendMemberCredentials', { email: record.email });
      await load();
    } catch (e) {
      setError(e?.response?.data?.error || e.message || 'Nu am putut trimite datele de acces.');
    }
    setSendingId('');
  };

  const pending = records.filter((record) => record.status === 'pending');
  const approved = records.filter((record) => record.status === 'approved');
  const rejected = records.filter((record) => record.status === 'rejected');

  return (
    <div className="space-y-8">
      <section>
        <h3 className="mb-2 text-lg font-black">Conturi noi în așteptare ({pending.length})</h3>
        <p className="mb-3 text-sm text-gray-400">
          Cine își creează cont nu poate intra în aplicație până nu aprobi contul aici.
        </p>
        {loading && <p className="text-sm text-gray-400">Se încarcă...</p>}
        {error && <p className="mb-3 text-sm text-red-400">{error}</p>}
        {!loading && pending.length === 0 && (
          <p className="text-sm text-gray-400">Nicio cerere de cont în așteptare.</p>
        )}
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
                  Aprobă
                </button>
                <button
                  type="button"
                  onClick={() => setStatus(record, 'rejected')}
                  disabled={busyId === record.id}
                  className="inline-flex items-center gap-1.5 rounded-full border border-red-500/40 px-3 py-1.5 text-xs font-bold text-red-300 hover:bg-red-500/10 disabled:opacity-50"
                >
                  <X className="h-3.5 w-3.5" />
                  Respinge
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {!loading && approved.length > 0 && (
        <section>
          <h3 className="mb-3 text-lg font-black">Conturi aprobate ({approved.length})</h3>
          <div className="space-y-3">
            {approved.map((record) => (
              <div
                key={record.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4"
              >
                <div>
                  <p className="font-bold text-white">{record.full_name || record.email}</p>
                  <p className="text-sm text-gray-400">{record.email}</p>
                  {record.temporary_password && (
                    <p className="mt-1 text-xs text-emerald-300">
                      {record.credentials_sent && record.credentials_sent_date
                        ? `Date de acces trimise pe ${formatSentDate(record.credentials_sent_date)}`
                        : 'Cont creat de administrator. Datele de acces nu au fost încă trimise.'}
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {record.temporary_password && (
                    <button
                      type="button"
                      onClick={() => sendCredentials(record)}
                      disabled={sendingId === record.id || busyId === record.id}
                      className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-50"
                    >
                      <Send className="h-3.5 w-3.5" />
                      {sendingId === record.id
                        ? 'Se trimite...'
                        : record.credentials_sent
                          ? 'Trimite din nou datele'
                          : 'Trimite datele pe email'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => revoke(record)}
                    disabled={busyId === record.id}
                    className="inline-flex items-center gap-1.5 rounded-full border border-red-500/40 px-3 py-1.5 text-xs font-bold text-red-300 hover:bg-red-500/10 disabled:opacity-50"
                  >
                    <Ban className="h-3.5 w-3.5" />
                    Revocă accesul
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {!loading && rejected.length > 0 && (
        <section>
          <h3 className="mb-3 text-lg font-black">Acces revocat / respins ({rejected.length})</h3>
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
                  Re-aprobă
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}