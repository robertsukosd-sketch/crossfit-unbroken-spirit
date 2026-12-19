import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, CalendarDays, Users, Ticket, Layers, ClipboardList, UserRound, LogOut, Eye } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import Logo from '@/components/landing/Logo';
import ProgramsManager from '@/components/program/admin/ProgramsManager';
import InvitesManager from '@/components/program/admin/InvitesManager';
import AccessManager from '@/components/program/admin/AccessManager';
import ScheduleManager from '@/components/program/admin/ScheduleManager';
import ResultsManager from '@/components/program/admin/ResultsManager';
import ThemeShell from '@/components/program/ThemeShell';
import { useAuth } from '@/lib/AuthContext';

const TABS = [
  { id: 'schedule', label: 'Programare', icon: CalendarDays },
  { id: 'results', label: 'Rezultate membri', icon: ClipboardList },
  { id: 'access', label: 'Membri', icon: Users },
  { id: 'invites', label: 'Invitații', icon: Ticket },
  { id: 'programs', label: 'Programe', icon: Layers },
];

const toItems = (res) => (Array.isArray(res) ? res : res?.items || []);

export default function ProgramAdmin() {
  const { user } = useAuth();
  const [defaultProgramId, setDefaultProgramId] = useState('');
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

  useEffect(() => {
    setDefaultProgramId(user?.default_program_id || '');
  }, [user?.default_program_id]);

  const setProgramAsDefault = async (programId) => {
    await base44.auth.updateMe({ default_program_id: programId });
    setDefaultProgramId(programId);
  };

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
    <ThemeShell>
    <main className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-zinc-800/80 bg-black/85 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-end px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              to="/program"
              title="Vezi ca membru"
              className="inline-flex items-center gap-1.5 rounded-full border border-blue-500/40 bg-blue-500/10 px-3 py-1.5 text-xs font-bold text-sky-300 hover:border-blue-500"
            >
              <Eye className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Vezi ca membru</span>
            </Link>
            <Link
              to="/profil"
              className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 px-3 py-1.5 text-xs font-bold text-gray-200 hover:border-blue-500 hover:text-sky-300"
            >
              <UserRound className="h-3.5 w-3.5" />
              Profil
            </Link>
            <button
              type="button"
              onClick={() => base44.auth.logout(window.location.href)}
              aria-label="Deconectare"
              title="Deconectare"
              className="inline-flex items-center justify-center rounded-full border border-zinc-700 p-2 text-red-300 hover:border-red-500/50"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
            <Logo size={28} />
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-4 pb-28 pt-6 sm:px-6 lg:pb-12">
        <div className="flex items-center gap-3">
          <ShieldCheck className="h-7 w-7 flex-shrink-0 text-sky-400" />
          <div>
            <h1 className="text-2xl font-black sm:text-4xl">Administrare program</h1>
            <p className="mt-1 text-sm text-gray-400">
              Aprobă membri, generează invitațiile și publică programarea pe zile.
            </p>
          </div>
        </div>

        <div className="mt-6 hidden flex-wrap gap-2 lg:flex">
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

        <div className="mt-6">
          {loading && <p className="text-sm text-gray-400">Se încarcă...</p>}
          {error && <p className="mb-4 text-sm text-red-400">{error}</p>}
          {!loading && tab === 'schedule' && (
            <ScheduleManager programs={programs} defaultProgramId={defaultProgramId} />
          )}
          {!loading && tab === 'access' && (
            <AccessManager requests={requests} programs={programs} onChanged={loadRequests} />
          )}
          {!loading && tab === 'invites' && <InvitesManager invites={invites} onChanged={loadInvites} />}
          {!loading && tab === 'programs' && (
            <ProgramsManager
              programs={programs}
              onChanged={loadPrograms}
              defaultProgramId={defaultProgramId}
              onSetDefault={setProgramAsDefault}
            />
          )}
          {!loading && tab === 'results' && <ResultsManager />}
        </div>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-zinc-800 bg-zinc-950/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
        <div className="mx-auto grid max-w-lg grid-cols-5">
          {TABS.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex flex-col items-center gap-0.5 px-1 pb-2 pt-2.5 text-center text-[10px] font-bold leading-tight transition ${
                  active ? 'text-sky-400' : 'text-gray-400 hover:text-gray-200'
                }`}
              >
                <Icon className="h-5 w-5" />
                {item.label}
                <span
                  className={`h-0.5 w-6 rounded-full ${active ? 'bg-sky-400' : 'bg-transparent'}`}
                />
              </button>
            );
          })}
        </div>
      </nav>
    </main>
    </ThemeShell>
  );
}