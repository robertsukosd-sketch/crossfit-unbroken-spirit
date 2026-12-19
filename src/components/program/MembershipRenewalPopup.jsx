import React, { useEffect, useState } from 'react';
import { differenceInCalendarDays, parseISO } from 'date-fns';
import { CalendarClock } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { todayISO } from '@/lib/programUtils';
import { formatMembershipDate } from '@/lib/membership';

const REMINDER_DAYS = [5, 3, 0];

/**
 * Pop-up for members in the member area: reminds them when the last day of
 * their subscription approaches (5 days before, 3 days before, on the last day).
 * Each reminder is shown once per member and subscription end date.
 */
export default function MembershipRenewalPopup({ userId, validUntil, enabled = true }) {
  const end = String(validUntil || '').slice(0, 10);
  const daysLeft = end ? differenceInCalendarDays(parseISO(end), parseISO(todayISO())) : -1;
  const active = Boolean(enabled && userId && end) && REMINDER_DAYS.includes(daysLeft);
  const storageKey = `renewal-notice:${userId}:${end}:${daysLeft}`;
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!active) {
      setOpen(false);
      return;
    }
    try {
      if (localStorage.getItem(storageKey)) return;
    } catch {
      // storage unavailable
    }
    setOpen(true);
  }, [active, storageKey]);

  const dismiss = () => {
    try {
      localStorage.setItem(storageKey, '1');
    } catch {
      // storage unavailable
    }
    setOpen(false);
  };

  if (!active) return null;

  const title =
    daysLeft === 0 ? 'Your membership ends today' : `Your membership ends in ${daysLeft} days`;

  return (
    <Dialog open={open} onOpenChange={(next) => !next && dismiss()}>
      <DialogContent className="w-[calc(100vw-2rem)] max-w-sm rounded-2xl border-zinc-800 bg-zinc-900 p-5 text-white">
        <DialogHeader>
          <div className="flex items-center gap-3 pr-6">
            <CalendarClock className="h-6 w-6 flex-shrink-0 text-sky-400" />
            <DialogTitle className="text-left text-lg font-black text-white">{title}</DialogTitle>
          </div>
        </DialogHeader>
        <p className="text-sm leading-6 text-gray-300">
          {daysLeft === 0
            ? 'Today is the last day of your subscription.'
            : `The last day of your subscription is ${formatMembershipDate(end)}.`}{' '}
          Contact your coach to renew and keep access to your program.
        </p>
        <button
          type="button"
          onClick={dismiss}
          className="mt-4 inline-flex w-full items-center justify-center rounded-full bg-blue-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-blue-500"
        >
          Got it
        </button>
      </DialogContent>
    </Dialog>
  );
}