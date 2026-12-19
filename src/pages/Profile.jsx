import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ChevronLeft,
  LogOut,
  Lock,
  Settings,
  CalendarDays,
  ShieldCheck,
  KeyRound,
} from 'lucide-react';
import { format, parseISO, isValid } from 'date-fns';
import { ro } from 'date-fns/locale';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import Logo from '@/components/landing/Logo';
import ChangePasswordForm from '@/components/program/ChangePasswordForm';
import MaxesSection from '@/components/program/MaxesSection';
import MobileAccountCard from '@/components/profile/MobileAccountCard';
import ThemeToggle from '@/components/profile/ThemeToggle';
import AvatarEditor from '@/components/profile/AvatarEditor';
import ThemeShell from '@/components/program/ThemeShell';
import MemberMobileNav from '@/components/program/MemberMobileNav';
import CollapsibleCard from '@/components/profile/CollapsibleCard';
import { ADMIN_PATH } from '@/lib/adminPaths';
import { membershipEnd } from '@/lib/membership';

const DESKTOP_QUERY = '(min-width: 1024px)';

function formatCreatedDate(value) {
  if (!value) return '—';
  const parsed = parseISO(value);
  if (!isValid(parsed)) return value;
  return format(parsed, 'd MMMM yyyy', { locale: ro });
}

function useIsDesktop() {
  const [isDesktop, setIsDesktop] = useState(
    () => typeof window !== 'undefined' && window.matchMedia(DESKTOP_QUERY).matches
  );

  useEffect(() => {
    const mq = window.matchMedia(DESKTOP_QUERY);
    const handleChange = (event) => setIsDesktop(event.matches);
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  return isDesktop;
}

export default function Profile() {
  const { user, isAuthenticated, isLoadingAuth } = useAuth();
  const [access, setAccess] = useState(null);
  const isDesktop = useIsDesktop();
  const displayName = access?.user_name || '';

  useEffect(() => {
    document.title = 'Profilul meu | CrossFit Unbroken Spirit';
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex, nofollow';
    document.head.appendChild(meta);
    return () => {
      document.head.removeChild(meta);
    };
  }, []);

  useEffect(() => {
    if (!user?.id) return;
    let active = true;
    base44.entities.AccessRequest.filter(
      { user_id: user.id },
      { sort: '-created_date', limit: 1 }
    )
      .then((res) => {
        const items = Array.isArray(res) ? res : res?.items || [];
        if (active) setAccess(items[0] || null);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [user?.id]);

  const isAdmin = user?.role === 'admin';
  const programStart = access?.approved_date ? formatCreatedDate(access.approved_date) : '';
  const validUntil = access?.approved_date ? formatCreatedDate(membershipEnd(access)) : '';

  return (
    <ThemeShell>
    <main className="min-h-screen">
      <div className="pointer-events-none absolute left-0 top-0 h-96 w-96 -translate-x-1/2 rounded-full bg-blue-600/20 blur-3xl" />

      {/* Mobile / tablet app bar */}
      {!isDesktop && (
        <div className="sticky top-0 z-30 border-b border-zinc-800/70 bg-black/80 backdrop-blur">
          <div className="mx-auto flex max-w-xl items-center gap-1 px-3 py-2">
            <Link
              to="/program"
              aria-label="Înapoi la program"
              className="flex h-10 w-10 items-center justify-center rounded-full text-sky-400 active:bg-zinc-800"
            >
              <ChevronLeft className="h-6 w-6" />
            </Link>
            <span className="text-base font-bold text-white">Profil</span>
            <div className="ml-auto flex items-center gap-1">
              <ThemeToggle />
            </div>
          </div>
        </div>
      )}

      <div className="relative z-10 mx-auto max-w-4xl px-4 pb-28 pt-5 sm:px-6 lg:py-12">
        {/* Desktop header */}
        {isDesktop && (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <Link
              to="/program"
              className="inline-flex items-center gap-2 text-sm font-semibold text-sky-400 hover:text-sky-300"
            >
              <ArrowLeft className="h-4 w-4" />
              Înapoi la program
            </Link>
            <div className="flex items-center gap-3">
              <ThemeToggle />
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
        )}

        {isLoadingAuth && (
          <div className="flex min-h-[50vh] items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-zinc-700 border-t-sky-400" />
          </div>
        )}

        {!isLoadingAuth && !isAuthenticated && (
          <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center text-center">
            <Lock className="mb-4 h-12 w-12 text-sky-400" />
            <h1 className="text-2xl font-black sm:text-3xl">Profilul meu</h1>
            <p className="mt-3 text-sm leading-6 text-gray-400">
              Autentifică-te pentru a vedea datele contului tău.
            </p>
            <button
              type="button"
              onClick={() => base44.auth.redirectToLogin(window.location.href)}
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-blue-600 px-6 py-3 text-sm font-bold text-white hover:bg-blue-500"
            >
              Autentificare
            </button>
          </div>
        )}

        {!isLoadingAuth && isAuthenticated && user && !isDesktop && (
          <div className="mx-auto max-w-xl">
            <h1 className="mt-1 text-3xl font-black tracking-tight">Profilul meu</h1>
            <p className="mt-1 text-sm text-gray-400">
              Datele contului tău și setările de securitate.
            </p>

            {user.must_change_password && (
              <div className="mt-4 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm leading-6 text-amber-200">
                Contul tău a fost creat de administrator. Schimbă parola temporară primită pe
                email pentru a putea folosi programul.
              </div>
            )}

            <MobileAccountCard
              user={user}
              displayName={displayName}
              formatCreatedDate={formatCreatedDate}
              programStart={programStart}
              validUntil={validUntil}
            />

            <p className="mb-2 mt-6 px-1 text-xs font-bold uppercase tracking-wide text-gray-500">
              Securitate
            </p>
            <CollapsibleCard
              icon={
                <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-blue-500/15 text-sky-400">
                  <KeyRound className="h-5 w-5" />
                </div>
              }
              title="Schimbă parola"
              subtitle="Introdu parola actuală și alege una nouă, de minimum 8 caractere."
              titleClassName="text-base font-black text-white"
              subtitleClassName="text-xs text-gray-400"
              className="rounded-3xl border border-zinc-800 bg-zinc-900/70 p-5"
            >
              <ChangePasswordForm variant="mobile" />
            </CollapsibleCard>

            <div className="-mx-1">
              <MaxesSection user={user} />
            </div>
          </div>
        )}

        {!isLoadingAuth && isAuthenticated && user && isDesktop && (
          <div>
            <div className="mt-8">
              <h1 className="text-3xl font-black sm:text-4xl">Profilul meu</h1>
              <p className="mt-2 text-sm text-gray-400">
                Datele contului tău, parola și maximalele tale.
              </p>
            </div>

            {user.must_change_password && (
              <div className="mt-6 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200">
                Contul tău a fost creat de administrator. Schimbă parola temporară primită pe
                email pentru a putea folosi programul.
              </div>
            )}

            <section className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 sm:p-6">
              <div className="flex items-center gap-3">
                <AvatarEditor user={user} size={56} />
                <h2 className="text-xl font-black sm:text-2xl">Datele contului</h2>
              </div>
              <dl className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-zinc-800 bg-black/40 px-4 py-3">
                  <dt className="text-[10px] font-bold uppercase tracking-wide text-gray-400">
                    Nume
                  </dt>
                  <dd className="mt-1 font-bold text-white">
                    {displayName || user.full_name || '—'}
                  </dd>
                </div>
                <div className="rounded-xl border border-zinc-800 bg-black/40 px-4 py-3">
                  <dt className="text-[10px] font-bold uppercase tracking-wide text-gray-400">
                    Email
                  </dt>
                  <dd className="mt-1 break-all font-bold text-white">{user.email}</dd>
                </div>
                <div className="rounded-xl border border-zinc-800 bg-black/40 px-4 py-3">
                  <dt className="text-[10px] font-bold uppercase tracking-wide text-gray-400">
                    Cont creat pe
                  </dt>
                  <dd className="mt-1 inline-flex items-center gap-1.5 font-bold text-white">
                    <CalendarDays className="h-4 w-4 text-sky-400" />
                    {formatCreatedDate(user.created_date)}
                  </dd>
                </div>
                <div className="rounded-xl border border-zinc-800 bg-black/40 px-4 py-3">
                  <dt className="text-[10px] font-bold uppercase tracking-wide text-gray-400">
                    Mod creare cont
                  </dt>
                  <dd className="mt-1 inline-flex items-center gap-1.5 font-bold text-white">
                    <ShieldCheck className="h-4 w-4 text-sky-400" />
                    {user.created_by_admin ? 'Cont creat de administrator' : 'Cont creat personal'}
                  </dd>
                </div>
                {programStart && (
                  <>
                    <div className="rounded-xl border border-zinc-800 bg-black/40 px-4 py-3">
                      <dt className="text-[10px] font-bold uppercase tracking-wide text-gray-400">
                        Început program
                      </dt>
                      <dd className="mt-1 inline-flex items-center gap-1.5 font-bold text-white">
                        <CalendarDays className="h-4 w-4 text-sky-400" />
                        {programStart}
                      </dd>
                    </div>
                    <div className="rounded-xl border border-zinc-800 bg-black/40 px-4 py-3">
                      <dt className="text-[10px] font-bold uppercase tracking-wide text-gray-400">
                        Valabil până la
                      </dt>
                      <dd className="mt-1 inline-flex items-center gap-1.5 font-bold text-white">
                        <CalendarDays className="h-4 w-4 text-sky-400" />
                        {validUntil}
                      </dd>
                    </div>
                  </>
                )}
              </dl>
            </section>

            <CollapsibleCard
              icon={<KeyRound className="mt-0.5 h-6 w-6 flex-shrink-0 text-sky-400" />}
              title="Schimbă parola"
              subtitle="Introdu parola actuală și alege una nouă, de minimum 8 caractere."
              className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 sm:p-6"
            >
              <ChangePasswordForm />
            </CollapsibleCard>

            <MaxesSection user={user} />
          </div>
        )}
      </div>
      {isAuthenticated && <MemberMobileNav />}
    </main>
    </ThemeShell>
  );
}