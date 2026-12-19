import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, LogOut, Lock, Clock, ShieldAlert, Settings, Ticket, UserRound, KeyRound } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import Logo from '@/components/landing/Logo';
import ProgramDayCard from '@/components/program/ProgramDayCard';
import ChangePasswordForm from '@/components/program/ChangePasswordForm';
import ResultsHistory from '@/components/program/ResultsHistory';
import { formatShortDate, todayISO } from '@/lib/programUtils';

const ADMIN_PATH = '/program-admin-x7k2-9pqr';

function StatusScreen({ icon: Icon, title, children, action }) {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center text-center">
      <Icon className="mb-4 h-12 w-12 text-sky-400" />
      <h1 className="text-2xl font-black sm:text-3xl">{title}</h1>
      <div className="mt-3 space-y-2 text-sm leading-6 text-gray-400">{children}</div>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export default function Program() {
  const { user, isAuthenticated, isLoadingAuth } = useAuth();
  const [state, setState] = useState({ loading: true, access: null, notice: '' });
  const [selectedId, setSelectedId] = useState(null);
  const [maxes, setMaxes] = useState({});
  const [resultsVersion, setResultsVersion] = useState(0);
  const inviteToken = useMemo(
    () => new URLSearchParams(window.location.search).get('invite'),
    []
  );

  useEffect(() => {
    document.title = 'Programul meu | CrossFit Unbroken Spirit';
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex, nofollow';
    document.head.appendChild(meta);
    return () => {
      document.head.removeChild(meta);
    };
  }, []);

  const loadMaxes = async () => {
    if (!user?.id) return;
    const page = await base44.entities.MemberMax.filter(
      { created_by_id: user.id },
      { limit: 100 }
    );
    const map = {};
    for (const record of page.items || []) map[record.movement] = record.value;
    setMaxes(map);
  };

  useEffect(() => {
    if (isLoadingAuth) return;
    if (!isAuthenticated) {
      setState({ loading: false, access: null, notice: '' });
      return;
    }
    let active = true;
    (async () => {
      let notice = '';
      try {
        if (inviteToken) {
          try {
            await base44.functions.invoke('redeemProgramInvite', { token: inviteToken });
          } catch (err) {
            notice = err?.response?.data?.error || 'Linkul de invitație nu este valid.';
          }
          window.history.replaceState(null, '', window.location.pathname);
        }
        const res = await base44.functions.invoke('getMyProgram', {});
        if (active) setState({ loading: false, access: res.data, notice });
        if (active) loadMaxes().catch(() => {});
      } catch (err) {
        if (active) {
          setState({
            loading: false,
            access: null,
            notice: err?.response?.data?.error || 'Nu am putut încărca programul.',
          });
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [isAuthenticated, isLoadingAuth, inviteToken]);

  const days = state.access?.days || [];
  const sortedDays = useMemo(
    () => [...days].sort((a, b) => String(a.date).localeCompare(String(b.date))),
    [days]
  );

  useEffect(() => {
    if (!sortedDays.length) return;
    setSelectedId((prev) => {
      if (prev && sortedDays.some((day) => day.id === prev)) return prev;
      const today = todayISO();
      const chosen =
        sortedDays.find((day) => day.date === today) ||
        sortedDays.find((day) => day.date > today) ||
        sortedDays[sortedDays.length - 1];
      return chosen.id;
    });
  }, [sortedDays]);

  const selectedDay = sortedDays.find((day) => day.id === selectedId) || sortedDays[0] || null;
  const status = state.access?.status;
  const isAdmin = user?.role === 'admin';
  const mustChangePassword = isAuthenticated && !!user?.must_change_password;

  return (
    <main className="min-h-screen bg-black text-white">
      <div className="pointer-events-none absolute left-0 top-0 h-96 w-96 -translate-x-1/2 rounded-full bg-blue-600/20 blur-3xl" />
      <div className="relative z-10 mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link to="/" className="inline-flex items-center gap-2 text-sm font-semibold text-sky-400 hover:text-sky-300">
            <ArrowLeft className="h-4 w-4" />
            Înapoi la site
          </Link>
          <div className="flex items-center gap-3">
            {isAuthenticated && (
              <Link
                to="/profil"
                className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 px-3 py-1.5 text-xs font-bold text-gray-200 hover:border-blue-500 hover:text-sky-300"
              >
                <UserRound className="h-3.5 w-3.5" />
                Profil
              </Link>
            )}
            {isAdmin && (
              <Link
                to={ADMIN_PATH}
                className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 px-3 py-1.5 text-xs font-bold text-gray-200 hover:border-blue-500 hover:text-sky-300"
              >
                <Settings className="h-3.5 w-3.5" />
                Administrare
              </Link>
            )}
            {isAuthenticated && (
              <button
                type="button"
                onClick={() => base44.auth.logout(window.location.href)}
                className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 px-3 py-1.5 text-xs font-bold text-gray-200 hover:border-red-500/50 hover:text-red-300"
              >
                <LogOut className="h-3.5 w-3.5" />
                Deconectare
              </button>
            )}
            <Logo size={32} />
          </div>
        </div>

        {mustChangePassword && (
          <div className="mx-auto mt-10 max-w-md">
            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-5 sm:p-6">
              <div className="flex items-start gap-3">
                <KeyRound className="mt-0.5 h-6 w-6 flex-shrink-0 text-amber-300" />
                <div>
                  <h1 className="text-xl font-black sm:text-2xl">Setează o parolă nouă</h1>
                  <p className="mt-1 text-sm text-gray-300">
                    Contul tău a fost creat de administrator. Pentru a continua, schimbă parola
                    temporară primită pe email.
                  </p>
                </div>
              </div>
              <ChangePasswordForm submitLabel="Salvează parola nouă" />
            </div>
          </div>
        )}

        {!mustChangePassword && (
          <>
        {(isLoadingAuth || state.loading) && (
          <div className="flex min-h-[50vh] items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-zinc-700 border-t-sky-400" />
          </div>
        )}

        {!isLoadingAuth && !state.loading && !isAuthenticated && (
          <StatusScreen
            icon={Lock}
            title="Programul de antrenament"
            action={
              <button
                type="button"
                onClick={() => base44.auth.redirectToLogin(window.location.href)}
                className="inline-flex items-center gap-2 rounded-full bg-blue-600 px-6 py-3 text-sm font-bold text-white hover:bg-blue-500"
              >
                <Ticket className="h-4 w-4" />
                Autentificare / Creează cont
              </button>
            }
          >
            {inviteToken ? (
              <p>
                Ai primit o invitație. Autentifică-te sau creează-ți cont pentru a continua, apoi un
                administrator va aproba accesul.
              </p>
            ) : (
              <p>
                Secțiune privată pentru membrii CrossFit Unbroken Spirit. Accesul se face pe bază de
                link de invitație primit de la antrenor.
              </p>
            )}
          </StatusScreen>
        )}

        {!isLoadingAuth && !state.loading && isAuthenticated && status === 'pending' && (
          <StatusScreen icon={Clock} title="Cererea ta este în așteptare">
            <p>
              Un administrator va aproba contul tău în curând. Vei avea acces la program imediat după
              aprobare.
            </p>
          </StatusScreen>
        )}

        {!isLoadingAuth && !state.loading && isAuthenticated && status === 'rejected' && (
          <StatusScreen icon={ShieldAlert} title="Accesul nu a fost aprobat">
            <p>Contactează-ne la sală pentru mai multe detalii.</p>
          </StatusScreen>
        )}

        {!isLoadingAuth && !state.loading && isAuthenticated && status === 'none' && (
          <StatusScreen icon={Ticket} title="Ai nevoie de o invitație">
            <p>
              {state.notice ||
                'Accesul la program se face pe bază de link de invitație primit de la antrenor.'}
            </p>
          </StatusScreen>
        )}

        {!isLoadingAuth && !state.loading && isAuthenticated && status === 'approved' && (
          <>
            <div className="mt-8">
              <h1 className="text-3xl font-black sm:text-4xl">Programul meu</h1>
              {state.access?.program?.name && (
                <p className="mt-2 text-sm font-semibold text-sky-300">
                  {state.access.program.name}
                </p>
              )}
            </div>

            {!state.access?.program ? (
              <StatusScreen icon={Clock} title="Nu ai încă un program alocat">
                <p>Administratorul trebuie să îți aloce un program.</p>
              </StatusScreen>
            ) : sortedDays.length === 0 ? (
              <StatusScreen icon={Clock} title="Programul nu are zile publicate">
                <p>Programarea pe zile va apărea aici de îndată ce este publicată.</p>
              </StatusScreen>
            ) : (
              <>
                <div className="mt-6 flex gap-2 overflow-x-auto pb-2">
                  {sortedDays.map((day) => {
                    const active = selectedDay?.id === day.id;
                    return (
                      <button
                        key={day.id}
                        type="button"
                        onClick={() => setSelectedId(day.id)}
                        className={`flex-shrink-0 rounded-xl border px-4 py-2 text-left transition ${
                          active
                            ? 'border-blue-500 bg-blue-600/20 text-white'
                            : 'border-zinc-800 bg-zinc-900/60 text-gray-300 hover:border-zinc-600'
                        }`}
                      >
                        <span className="block text-xs font-bold uppercase tracking-wide text-sky-300">
                          {formatShortDate(day.date)}
                        </span>
                        {day.title && (
                          <span className="block max-w-[180px] truncate text-sm font-bold">
                            {day.title}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-4">
                  <ProgramDayCard
                    day={selectedDay}
                    maxes={maxes}
                    onResultSaved={() => setResultsVersion((v) => v + 1)}
                  />
                </div>
              </>
            )}

            <ResultsHistory key={resultsVersion} />
          </>
        )}
          </>
        )}
      </div>
    </main>
  );
}