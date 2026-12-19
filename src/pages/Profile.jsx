import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  LogOut,
  Lock,
  Settings,
  CalendarDays,
  ShieldCheck,
  KeyRound,
} from 'lucide-react';
import { format, parseISO, isValid } from 'date-fns';
import { enUS } from 'date-fns/locale';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import MemberTopBar from '@/components/program/MemberTopBar';
import ChangePasswordForm from '@/components/program/ChangePasswordForm';
import MaxesSection from '@/components/program/MaxesSection';
import MobileAccountCard from '@/components/profile/MobileAccountCard';
import ThemeToggle from '@/components/profile/ThemeToggle';
import AvatarEditor from '@/components/profile/AvatarEditor';
import EditProfileDialog from '@/components/profile/EditProfileDialog';
import ThemeShell from '@/components/program/ThemeShell';
import MemberMobileNav from '@/components/program/MemberMobileNav';
import MembershipRenewalPopup from '@/components/program/MembershipRenewalPopup';
import SubscriptionRemindersToggle from '@/components/profile/SubscriptionRemindersToggle';
import CollapsibleCard from '@/components/profile/CollapsibleCard';
import { ADMIN_PATH } from '@/lib/adminPaths';
import { membershipEnd } from '@/lib/membership';

const DESKTOP_QUERY = '(min-width: 1024px)';

function formatCreatedDate(value) {
  if (!value) return '—';
  const parsed = parseISO(value);
  if (!isValid(parsed)) return value;
  return format(parsed, 'd MMMM yyyy', { locale: enUS });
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
    document.title = 'My profile | CrossFit Unbroken Spirit';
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

      <div className="relative z-10 mx-auto max-w-4xl px-4 pb-28 pt-5 sm:px-6 lg:py-12">
        <MemberTopBar
          left={
            <Link
              to="/competitor-programming"
              className="hidden items-center gap-2 text-sm font-semibold text-sky-400 hover:text-sky-300 lg:inline-flex"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to program
            </Link>
          }
          right={
            <>
              {isDesktop && isAdmin && (
                <Link
                  to={ADMIN_PATH}
                  className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 px-3 py-1.5 text-xs font-bold text-gray-200 hover:border-blue-500 hover:text-sky-300"
                >
                  <Settings className="h-3.5 w-3.5" />
                  Admin
                </Link>
              )}
              {isDesktop && isAuthenticated && (
                <button
                  type="button"
                  onClick={() => base44.auth.logout(window.location.href)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 px-3 py-1.5 text-xs font-bold text-gray-200 hover:border-red-500/50 hover:text-red-300"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Log out
                </button>
              )}
              <span className="hidden lg:inline-flex">
                <ThemeToggle />
              </span>
            </>
          }
        />

        {isLoadingAuth && (
          <div className="flex min-h-[50vh] items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-zinc-700 border-t-sky-400" />
          </div>
        )}

        {!isLoadingAuth && !isAuthenticated && (
          <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center text-center">
            <Lock className="mb-4 h-12 w-12 text-sky-400" />
            <h1 className="text-2xl font-black sm:text-3xl">My profile</h1>
            <p className="mt-3 text-sm leading-6 text-gray-400">
              Log in to see your account details.
            </p>
            <button
              type="button"
              onClick={() => base44.auth.redirectToLogin(window.location.href)}
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-blue-600 px-6 py-3 text-sm font-bold text-white hover:bg-blue-500"
            >
              Log in
            </button>
          </div>
        )}

        {!isLoadingAuth && isAuthenticated && user && !isDesktop && (
          <div className="mx-auto mt-5 max-w-xl">
            <div className="mt-1 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h1 className="text-3xl font-black tracking-tight">My profile</h1>
                <p className="mt-1 text-sm text-gray-400">
                  Your account details and security settings.
                </p>
              </div>
              <div className="flex-shrink-0">
                <ThemeToggle />
              </div>
            </div>

            {user.must_change_password && (
              <div className="mt-4 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm leading-6 text-amber-200">
                Your account was created by an administrator. Change the temporary password you
                received by email to use the program.
              </div>
            )}

            <MobileAccountCard
              user={user}
              displayName={displayName}
              formatCreatedDate={formatCreatedDate}
              programStart={programStart}
              validUntil={validUntil}
            />

            <div className="mt-4 rounded-3xl border border-zinc-800 bg-zinc-900/70 p-5">
              <SubscriptionRemindersToggle user={user} />
            </div>

            <p className="mb-2 mt-6 px-1 text-xs font-bold uppercase tracking-wide text-gray-500">
              Security
            </p>
            <CollapsibleCard
              icon={
                <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-blue-500/15 text-sky-400">
                  <KeyRound className="h-5 w-5" />
                </div>
              }
              title="Change password"
              subtitle="Enter your current password and choose a new one, at least 8 characters."
              titleClassName="text-base font-black text-white"
              subtitleClassName="mt-2 text-xs text-gray-400"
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
              <h1 className="text-3xl font-black sm:text-4xl">My profile</h1>
              <p className="mt-2 text-sm text-gray-400">
                Your account details, password and maxes.
              </p>
            </div>

            {user.must_change_password && (
              <div className="mt-6 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200">
                Your account was created by an administrator. Change the temporary password you
                received by email to use the program.
              </div>
            )}

            <section className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 sm:p-6">
              <div className="flex items-center gap-3">
                <AvatarEditor user={user} size={56} />
                <h2 className="text-xl font-black sm:text-2xl">Account details</h2>
                <EditProfileDialog user={user} />
              </div>
              <dl className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-zinc-800 bg-black/40 px-4 py-3">
                  <dt className="text-[10px] font-bold uppercase tracking-wide text-gray-400">
                    Name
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
                    Account created
                  </dt>
                  <dd className="mt-1 inline-flex items-center gap-1.5 font-bold text-white">
                    <CalendarDays className="h-4 w-4 text-sky-400" />
                    {formatCreatedDate(user.created_date)}
                  </dd>
                </div>
                <div className="rounded-xl border border-zinc-800 bg-black/40 px-4 py-3">
                  <dt className="text-[10px] font-bold uppercase tracking-wide text-gray-400">
                    Account created via
                  </dt>
                  <dd className="mt-1 inline-flex items-center gap-1.5 font-bold text-white">
                    <ShieldCheck className="h-4 w-4 text-sky-400" />
                    {user.created_by_admin ? 'Created by an administrator' : 'Self-created'}
                  </dd>
                </div>
                {programStart && (
                  <>
                    <div className="rounded-xl border border-zinc-800 bg-black/40 px-4 py-3">
                      <dt className="text-[10px] font-bold uppercase tracking-wide text-gray-400">
                        Program start
                      </dt>
                      <dd className="mt-1 inline-flex items-center gap-1.5 font-bold text-white">
                        <CalendarDays className="h-4 w-4 text-sky-400" />
                        {programStart}
                      </dd>
                    </div>
                    <div className="rounded-xl border border-zinc-800 bg-black/40 px-4 py-3">
                      <dt className="text-[10px] font-bold uppercase tracking-wide text-gray-400">
                        Valid until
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

            <section className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 sm:p-6">
              <SubscriptionRemindersToggle user={user} />
            </section>

            <CollapsibleCard
              icon={<KeyRound className="mt-0.5 h-6 w-6 flex-shrink-0 text-sky-400" />}
              title="Change password"
              subtitle="Enter your current password and choose a new one, at least 8 characters."
              className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 sm:p-6"
            >
              <ChangePasswordForm />
            </CollapsibleCard>

            <MaxesSection user={user} />
          </div>
        )}
      </div>
      {isAuthenticated && <MemberMobileNav />}
      {isAuthenticated && !isAdmin && (
        <MembershipRenewalPopup
          userId={user?.id}
          validUntil={access?.approved_date ? membershipEnd(access) : ''}
          enabled={user?.subscription_reminders !== false}
        />
      )}
    </main>
    </ThemeShell>
  );
}