import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import Logo from '@/components/landing/Logo';
import ProgramsManager from '@/components/program/admin/ProgramsManager';
import InvitesManager from '@/components/program/admin/InvitesManager';
import AccessManager from '@/components/program/admin/AccessManager';
import ScheduleManager from '@/components/program/admin/ScheduleManager';

const TABS = [
  { id: 'schedule', label: 'Programare' },
  { id: 'access', label: 'Cereri & membri' },
  { id: 'invites', label: 'Invitații' },
  { id: 'programs', label: 'Programe' },
];

const toItems = (res) => (Array.isArray(res) ? res : res?.items || []);

export default function ProgramAdmin() {
  const [tab, setTab] = useState('schedule');
  const [programs, setPrograms] = useState([]);
  const [requests, setRequests] = useState([]);
  const [invites, setInvites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    document.title = 'Administrare program | CrossFit Unbroken Spirit';
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex, nofollow';
    document.head.appendChild(meta);
    return () => {
      document.head.removeChild(meta);
    };
  }, []);

  const loadPrograms = useCallback(async () => {
    const res = await base44.entities.TrainingProgram.list({ sort: '-created_date', limit: 200 });
    setPrograms(toItems(res));
  }, []);

  const loadRequests = useCallback(async () => {
    const res = await base44.entities.AccessRequest.list({ sort: '-created_date', limit: 500 });
    setRequests(toItems(res));
  }, []);

  const loadInvites = useCallback(async () => {
    const res = await base44.entities.InviteLink.list({ sort: '-created_date', limit: 200 });
    setInvites(toItems(res));
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        await Promise.all([loadPrograms(), loadRequests(), loadInvites()]);
      } catch (e) {
        if (active) setError(e.message || 'Nu am putut încărca datele.');
      }
      if (active) setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [loadPrograms, loadRequests, loadInvites]);

  return (
    <main className="min-h-screen bg-black text-white">
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link to="/" className="inline-flex items-center gap-2 text-sm font-semibold text-sky-400 hover:text-sky-300">
            <ArrowLeft className="h-4 w-4" />
            Înapoi la site
          </Link>
          <Logo size={32} />
        </div>

        <div className="mt-8 flex items-center gap-3">
          <ShieldCheck className="h-8 w-8 text-sky-400" />
          <div>
            <h1 className="text-3xl font-black sm:text-4xl">Administrare program</h1>
            <p className="mt-1 text-sm text-gray-400">
              Aprobă membri, generează invitații și publică programarea pe zile.
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-2">
          {TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`rounded-full px-4 py-2 text-sm font-bold transition ${
                tab === item.id
                  ? 'bg-blue-600 text-white'
                  : 'border border-zinc-700 text-gray-300 hover:border-blue-500 hover:text-sky-300'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="mt-8">
          {loading && <p className="text-sm text-gray-400">Se încarcă...</p>}
          {error && <p className="mb-4 text-sm text-red-400">{error}</p>}
          {!loading && tab === 'schedule' && <ScheduleManager programs={programs} />}
          {!loading && tab === 'access' && (
            <AccessManager requests={requests} programs={programs} onChanged={loadRequests} />
          )}
          {!loading && tab === 'invites' && <InvitesManager invites={invites} onChanged={loadInvites} />}
          {!loading && tab === 'programs' && (
            <ProgramsManager programs={programs} onChanged={loadPrograms} />
          )}
        </div>
      </div>
    </main>
  );
}