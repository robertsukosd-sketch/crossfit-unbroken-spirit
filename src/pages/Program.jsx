import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { addDays, format, parseISO, startOfWeek } from 'date-fns';
import { LogOut, Lock, Clock, ShieldAlert, Settings, Ticket, UserRound, KeyRound } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import MemberTopBar from '@/components/program/MemberTopBar';
import ProgramDayCard from '@/components/program/ProgramDayCard';
import ResultsCalendar from '@/components/program/ResultsCalendar';
import ChangePasswordForm from '@/components/program/ChangePasswordForm';
import VerifyEmailForm from '@/components/program/VerifyEmailForm';
import RegisterForm from '@/components/program/RegisterForm';
import { todayISO } from '@/lib/programUtils';
import { addCalendarMonth, formatMembershipDate } from '@/lib/membership';
import { fetchMemberMaxRecords, maxValues } from '@/lib/memberMax';
import { ADMIN_PATH } from '@/lib/adminPaths';
import ThemeShell from '@/components/program/ThemeShell';
import MemberMobileNav from '@/components/program/MemberMobileNav';
import MembershipRenewalPopup from '@/components/program/MembershipRenewalPopup';
import useIsDesktop from '@/hooks/useIsDesktop';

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
  const isDesktop = useIsDesktop();
  const [state, setState] = useState({ loading: true, access: null, notice: '' });
  const [selectedDate, setSelectedDate] = useState(null);
  const [maxes, setMaxes] = useState({});
  const [showActivate, setShowActivate] = useState(false);
  const [showRegister, setShowRegister] = useState(false);
  const inviteToken = useMemo(
    () => new URLSearchParams(window.location.search).get('invite'),
    []
  );

  useEffect(() => {
    document.title = 'My program | CrossFit Unbroken Spirit';
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex, nofollow';
    document.head.appendChild(meta);
    return () => {
      document.head.removeChild(meta);
    };
  }, []);

  const loadMaxes = useCallback(async () => {
    if (!user?.id) return;
    const records = await fetchMemberMaxRecords(user.id);
    setMaxes(maxValues(records));
  }, [user?.id]);

  // Keep weight suggestions current whenever the member returns to the page
  // (for example after updating a max in another tab or on the profile page).
  useEffect(() => {
    if (!isAuthenticated || !user?.id) return;
    const refresh = () => {
      if (document.visibilityState === 'visible') loadMaxes().catch(() => {});
    };
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [isAuthenticated, user?.id, loadMaxes]);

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
            notice = err?.response?.data?.error || 'This invite link is not valid.';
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
            notice: err?.response?.data?.error || 'Could not load your program.',
          });
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [isAuthenticated, isLoadingAuth, inviteToken]);

  const memberSince = state.access?.member_since || null;
  const isAdmin = user?.role === 'admin';
  const validUntil =
    state.access?.valid_until || (isAdmin ? '' : addCalendarMonth(memberSince || '')) || '';
  const endOfNextWeek = useMemo(
    () => format(addDays(startOfWeek(parseISO(todayISO()), { weekStartsOn: 1 }), 13), 'yyyy-MM-dd'),
    []
  );
  const maxAllowedDate = validUntil && validUntil < endOfNextWeek ? validUntil : endOfNextWeek;
  const isExpired = !isAdmin && Boolean(validUntil) && todayISO() > validUntil;
  const days = state.access?.days || [];
  const earliestProgramDate = useMemo(() => {
    const list = days.map((day) => day.date).filter(Boolean).sort();
    return list[0] || null;
  }, [days]);
  const minAllowedDate = useMemo(
    () => memberSince || earliestProgramDate || null,
    [memberSince, earliestProgramDate]
  );
  const sortedDays = useMemo(
    () =>
      [...days]
        .sort((a, b) => String(a.date).localeCompare(String(b.date)))
        .filter((day) => {
          if (memberSince && day.date < memberSince) return false;
          return day.date <= maxAllowedDate;
        }),
    [days, memberSince, maxAllowedDate]
  );

  useEffect(() => {
    if (!sortedDays.length) {
      setSelectedDate((prev) => prev || todayISO());
      return;
    }
    setSelectedDate((prev) => {
      if (prev && sortedDays.some((day) => day.date === prev)) return prev;
      const today = todayISO();
      const chosen =
        sortedDays.find((day) => day.date === today) ||
        sortedDays.find((day) => day.date > today) ||
        sortedDays[sortedDays.length - 1];
      return chosen.date;
    });
  }, [sortedDays]);

  const selectedDay = sortedDays.find((day) => day.date === selectedDate) || null;
  const status = state.access?.status;
  const mustChangePassword = isAuthenticated && !!user?.must_change_password;

  return (
    <ThemeShell>
    <main className="min-h-screen">
      <div className="pointer-events-none absolute left-0 top-0 h-96 w-96 -translate-x-1/2 rounded-full bg-blue-600/20 blur-3xl" />
      <div className="relative z-10 mx-auto max-w-4xl px-3 pb-28 pt-6 sm:px-4 sm:pt-8 lg:px-6 lg:py-12">
        <MemberTopBar
          right={
            isDesktop ? (
              <>
                {isAuthenticated && (
                  <Link
                    to="/profil"
                    className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 px-3 py-1.5 text-xs font-bold text-gray-200 hover:border-blue-500 hover:text-sky-300"
                  >
                    <UserRound className="h-3.5 w-3.5" />
                    Profile
                  </Link>
                )}
                {isAdmin && (
                  <Link
                    to={ADMIN_PATH}
                    className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 px-3 py-1.5 text-xs font-bold text-gray-200 hover:border-blue-500 hover:text-sky-300"
                  >
                    <Settings className="h-3.5 w-3.5" />
                    Admin
                  </Link>
                )}
                {isAuthenticated && (
                  <button
                    type="button"
                    onClick={() => base44.auth.logout(window.location.href)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 px-3 py-1.5 text-xs font-bold text-gray-200 hover:border-red-500/50 hover:text-red-300"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Log out
                  </button>
                )}
              </>
            ) : undefined
          }
        />

        {mustChangePassword && (
          <div className="mx-auto mt-10 max-w-md">
            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-5 sm:p-6">
              <div className="flex items-start gap-3">
                <KeyRound className="mt-0.5 h-6 w-6 flex-shrink-0 text-amber-300" />
                <div>
                  <h1 className="text-xl font-black sm:text-2xl">Set a new password</h1>
                  <p className="mt-1 text-sm text-gray-300">
                    Your account was created by an administrator. To continue, change the temporary
                    password you received by email.
                  </p>
                </div>
              </div>
              <ChangePasswordForm submitLabel="Save new password" />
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
            title="Training program"
            action={
              <div className="flex w-full flex-col items-center gap-3">
                <div className="flex w-full max-w-sm flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => base44.auth.redirectToLogin(window.location.href)}
                    className="inline-flex items-center justify-center gap-2 rounded-full bg-blue-600 px-6 py-3 text-sm font-bold text-white hover:bg-blue-500"
                  >
                    <Ticket className="h-4 w-4" />
                    Log in
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowRegister((v) => !v);
                      setShowActivate(false);
                    }}
                    className="inline-flex items-center justify-center rounded-full border border-zinc-700 px-6 py-3 text-sm font-bold text-gray-100 hover:border-blue-500 hover:text-sky-300"
                  >
                    Create account
                  </button>
                </div>
                {showRegister && <RegisterForm />}
                {showActivate ? (
                  <VerifyEmailForm />
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setShowActivate(true);
                      setShowRegister(false);
                    }}
                    className="text-xs font-bold text-sky-400 underline hover:text-sky-300"
                  >
                    Account created by an administrator? Activate your account
                  </button>
                )}
              </div>
            }
          >
            {inviteToken ? (
              <p>
                You received an invitation. Log in or create your account to continue, then an
                administrator will approve your access.
              </p>
            ) : (
              <p>
                Private section for CrossFit Unbroken Spirit members. Access is granted through an
                invite link received from your coach.
              </p>
            )}
          </StatusScreen>
        )}

        {!isLoadingAuth && !state.loading && isAuthenticated && status === 'pending' && (
          <StatusScreen icon={Clock} title="Your request is pending">
            <p>
              An administrator will approve your account soon. You will have access to the program
              right after approval.
            </p>
          </StatusScreen>
        )}

        {!isLoadingAuth && !state.loading && isAuthenticated && status === 'rejected' && (
          <StatusScreen icon={ShieldAlert} title="Access was not approved">
            <p>Contact us at the gym for more details.</p>
          </StatusScreen>
        )}

        {!isLoadingAuth && !state.loading && isAuthenticated && status === 'none' && (
          <StatusScreen icon={Ticket} title="You need an invitation">
            <p>
              {state.notice ||
                'Access to the program is granted through an invite link received from your coach.'}
            </p>
          </StatusScreen>
        )}

        {!isLoadingAuth && !state.loading && isAuthenticated && status === 'approved' && isExpired && (
          <StatusScreen icon={ShieldAlert} title="Your program has expired">
            <p>
              Program access was valid until {formatMembershipDate(validUntil)}. Contact us at the
              gym to renew your membership.
            </p>
          </StatusScreen>
        )}

        {!isLoadingAuth && !state.loading && isAuthenticated && status === 'approved' && !isExpired && (
          <>
            {!state.access?.program ? (
              <StatusScreen icon={Clock} title="No program assigned yet">
                <p>An administrator needs to assign you a program.</p>
              </StatusScreen>
            ) : (
              <>
                <div className="mt-6">
                  <ResultsCalendar
                    dates={sortedDays.map((day) => day.date)}
                    selectedDate={selectedDate}
                    onSelect={setSelectedDate}
                    minDate={minAllowedDate || undefined}
                    maxDate={maxAllowedDate}
                    monthPicker
                    title="Program calendar"
                    hint="Swipe horizontally or use the arrows to move between weeks. The blue dot marks days with a published program."
                  />
                </div>

                <div className="mt-4">
                  {selectedDay ? (
                    <ProgramDayCard day={selectedDay} maxes={maxes} />
                  ) : (
                    <div className="rounded-3xl border border-zinc-800 bg-zinc-900/60 p-6 text-center text-sm text-gray-400">
                      No program published for this day. Pick a day marked with a blue dot.
                    </div>
                  )}
                </div>
              </>
            )}
          </>
        )}
          </>
        )}
      </div>
      {isAuthenticated && <MemberMobileNav />}
      {isAuthenticated && !isAdmin && (
        <MembershipRenewalPopup
          userId={user?.id}
          validUntil={state.access?.valid_until}
          enabled={user?.subscription_reminders !== false}
        />
      )}
    </main>
    </ThemeShell>
  );
}