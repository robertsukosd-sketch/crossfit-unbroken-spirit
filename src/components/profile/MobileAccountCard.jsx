import React from 'react';
import { CalendarClock, CalendarDays, ShieldCheck } from 'lucide-react';
import AvatarEditor from './AvatarEditor';
import EditProfileDialog from './EditProfileDialog';

/** Native-app style account card for the mobile / tablet profile page. */
export default function MobileAccountCard({
  user,
  displayName,
  formatCreatedDate,
  programStart,
  validUntil,
}) {
  const name = displayName || user.full_name || user.email || '';

  return (
    <section className="mt-5 overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-900/70">
      <div className="flex items-center gap-4 px-5 py-5">
        <AvatarEditor user={user} size={64} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="truncate text-lg font-black text-white">{name}</p>
            <EditProfileDialog user={user} />
          </div>
          <p className="truncate text-sm text-gray-400">{user.email}</p>
        </div>
      </div>
      <div className="divide-y divide-zinc-800 border-t border-zinc-800">
        <div className="flex items-center justify-between gap-3 px-5 py-3.5">
          <span className="flex items-center gap-2 text-sm text-gray-400">
            <CalendarDays className="h-4 w-4 flex-shrink-0 text-sky-400" />
            Account created
          </span>
          <span className="text-right text-sm font-bold text-white">
            {formatCreatedDate(user.created_date)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-3 px-5 py-3.5">
          <span className="flex items-center gap-2 text-sm text-gray-400">
            <ShieldCheck className="h-4 w-4 flex-shrink-0 text-sky-400" />
            Account created via
          </span>
          <span
            className={`rounded-full px-2.5 py-1 text-xs font-bold ${
              user.created_by_admin
                ? 'bg-sky-500/15 text-sky-300'
                : 'bg-zinc-800 text-gray-300'
            }`}
          >
            {user.created_by_admin ? 'Created by an administrator' : 'Self-created'}
          </span>
        </div>
        {programStart && (
          <>
            <div className="flex items-center justify-between gap-3 px-5 py-3.5">
              <span className="flex items-center gap-2 text-sm text-gray-400">
                <CalendarDays className="h-4 w-4 flex-shrink-0 text-sky-400" />
                Program start
              </span>
              <span className="text-right text-sm font-bold text-white">{programStart}</span>
            </div>
            <div className="flex items-center justify-between gap-3 px-5 py-3.5">
              <span className="flex items-center gap-2 text-sm text-gray-400">
                <CalendarClock className="h-4 w-4 flex-shrink-0 text-sky-400" />
                Valid until
              </span>
              <span className="text-right text-sm font-bold text-white">{validUntil}</span>
            </div>
          </>
        )}
      </div>
    </section>
  );
}