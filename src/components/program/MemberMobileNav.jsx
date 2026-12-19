import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { UserRound, CalendarDays, History, Settings, LogOut } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { ADMIN_PATH } from '@/lib/adminPaths';

const RESULTS_ID = 'istoric-rezultate';

/** App-style bottom navigation for members on mobile and tablet. */
export default function MemberMobileNav() {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const isAdmin = user?.role === 'admin';
  const isProgram = location.pathname === '/program';
  const isProfile = location.pathname === '/profil';
  const isResults = isProgram && location.hash === '#rezultate';

  const goResults = () => {
    if (isProgram) {
      document.getElementById(RESULTS_ID)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      navigate('/program#rezultate');
    }
  };

  const items = [
    { key: 'profile', label: 'Profil', icon: UserRound, active: isProfile, to: '/profil' },
    {
      key: 'program',
      label: 'Program',
      icon: CalendarDays,
      active: isProgram && !isResults,
      to: '/program',
    },
    { key: 'results', label: 'Rezultate', icon: History, active: isResults, onClick: goResults },
  ];
  if (isAdmin) {
    items.push({
      key: 'admin',
      label: 'Administrare',
      icon: Settings,
      active: location.pathname === ADMIN_PATH,
      to: ADMIN_PATH,
    });
  }

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-zinc-800 bg-zinc-950/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
      <div className="mx-auto flex max-w-xl items-stretch">
        {items.map((item) => {
          const Icon = item.icon;
          const className = `flex flex-1 flex-col items-center gap-0.5 px-1 pb-2 pt-2.5 text-center text-[10px] font-bold leading-tight transition ${
            item.active ? 'text-sky-400' : 'text-gray-400 hover:text-gray-200'
          }`;
          const content = (
            <>
              <Icon className="h-5 w-5" />
              {item.label}
              <span
                className={`h-0.5 w-6 rounded-full ${item.active ? 'bg-sky-400' : 'bg-transparent'}`}
              />
            </>
          );
          return item.to ? (
            <Link key={item.key} to={item.to} className={className}>
              {content}
            </Link>
          ) : (
            <button key={item.key} type="button" onClick={item.onClick} className={className}>
              {content}
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => base44.auth.logout(window.location.href)}
          className="flex flex-1 flex-col items-center gap-0.5 px-1 pb-2 pt-2.5 text-center text-[10px] font-bold leading-tight text-red-300 transition hover:text-red-200"
        >
          <LogOut className="h-5 w-5" />
          Deconectare
          <span className="h-0.5 w-6 rounded-full bg-transparent" />
        </button>
      </div>
    </nav>
  );
}