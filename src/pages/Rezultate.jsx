import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Lock } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import MemberTopBar from '@/components/program/MemberTopBar';
import ThemeShell from '@/components/program/ThemeShell';
import ResultsHistory from '@/components/program/ResultsHistory';
import MemberMobileNav from '@/components/program/MemberMobileNav';
import useIsDesktop from '@/hooks/useIsDesktop';

export default function Rezultate() {
  const { isAuthenticated, isLoadingAuth } = useAuth();
  const isDesktop = useIsDesktop();

  useEffect(() => {
    document.title = 'My results | CrossFit Unbroken Spirit';
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex, nofollow';
    document.head.appendChild(meta);
    return () => {
      document.head.removeChild(meta);
    };
  }, []);

  return (
    <ThemeShell>
      <main className="min-h-screen">
        <div className="pointer-events-none absolute left-0 top-0 h-96 w-96 -translate-x-1/2 rounded-full bg-blue-600/20 blur-3xl" />
        <div className="relative z-10 mx-auto max-w-4xl px-3 pb-28 pt-6 sm:px-4 sm:pt-8 lg:px-6 lg:py-12">
          <MemberTopBar
            left={
              isDesktop ? (
                <Link
                  to="/competitor-programming"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-sky-400 hover:text-sky-300"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back to program
                </Link>
              ) : undefined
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
              <h1 className="text-2xl font-black sm:text-3xl">My results</h1>
              <p className="mt-3 text-sm leading-6 text-gray-400">
                Log in to see your results history.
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

          {!isLoadingAuth && isAuthenticated && (
            <div className="mt-6">
              <ResultsHistory />
            </div>
          )}
        </div>
        {isAuthenticated && <MemberMobileNav />}
      </main>
    </ThemeShell>
  );
}