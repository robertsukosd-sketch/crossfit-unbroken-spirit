import React from 'react';
import { CalendarDays, ShieldCheck } from 'lucide-react';

/** Native-app style account card for the mobile / tablet profile page. */
export default function MobileAccountCard({ user, displayName, formatCreatedDate }) {
  const name = displayName || user.full_name || user.email || '';
  const initials =
    name
      .split(/[\s.@_-]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join('') || '?';

  return (
    <section className="mt-5 overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-900/70">
      <div className="flex items-center gap-4 px-5 py-5">
        <div className="flex h-16 w-16 flex-shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-sky-400 text-xl font-black text-white">
          {initials}
        </div>
        <div className="min-w-0">
          <p className="truncate text-lg font-black text-white">{name}</p>
          <p className="truncate text-sm text-gray-400">{user.email}</p>
        </div>
      </div>
      <div className="divide-y divide-zinc-800 border-t border-zinc-800">
        <div className="flex items-center justify-between gap-3 px-5 py-3.5">
          <span className="flex items-center gap-2 text-sm text-gray-400">
            <CalendarDays className="h-4 w-4 flex-shrink-0 text-sky-400" />
            Cont creat pe
          </span>
          <span className="text-right text-sm font-bold text-white">
            {formatCreatedDate(user.created_date)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-3 px-5 py-3.5">
          <span className="flex items-center gap-2 text-sm text-gray-400">
            <ShieldCheck className="h-4 w-4 flex-shrink-0 text-sky-400" />
            Mod creare cont
          </span>
          <span
            className={`rounded-full px-2.5 py-1 text-xs font-bold ${
              user.created_by_admin
                ? 'bg-sky-500/15 text-sky-300'
                : 'bg-zinc-800 text-gray-300'
            }`}
          >
            {user.created_by_admin ? 'Creat de administrator' : 'Creat personal'}
          </span>
        </div>
      </div>
    </section>
  );
}