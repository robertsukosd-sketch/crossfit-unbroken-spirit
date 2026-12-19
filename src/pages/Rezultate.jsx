import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Lock } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import Logo from '@/components/landing/Logo';
import ThemeToggle from '@/components/profile/ThemeToggle';
import ThemeShell from '@/components/program/ThemeShell';
import ResultsHistory from '@/components/program/ResultsHistory';
import MemberMobileNav from '@/components/program/MemberMobileNav';

export default function Rezultate() {
  const { isAuthenticated, isLoadingAuth } = useAuth();

  useEffect(() => {
    document.title = 'Rezultatele mele | CrossFit Unbroken Spirit';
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
          <div className="flex items-center justify-between gap-3">
            <Link
              to="/program"
              className="inline-flex items-center gap-2 text-sm font-semibold text-sky-400 hover:text-sky-300"
            >
              <ArrowLeft className="h-4 w-4" />
              Înapoi la program
            </Link>
            <div className="flex items-center gap-3">
              <ThemeToggle />
              <Logo size={32} />
            </div>
          </div>

          {isLoadingAuth && (
            <div className="flex min-h-[50vh] items-center justify-center">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-zinc-700 border-t-sky-400" />
            </div>
          )}

          {!isLoadingAuth && !isAuthenticated && (
            <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center text-center">
              <Lock className="mb-4 h-12 w-12 text-sky-400" />
              <h1 className="text-2xl font-black sm:text-3xl">Rezultatele mele</h1>
              <p className="mt-3 text-sm leading-6 text-gray-400">
                Autentifică-te pentru a vedea istoricul rezultatelor tale.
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