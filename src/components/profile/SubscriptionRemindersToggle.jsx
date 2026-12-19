import React, { useEffect, useState } from 'react';
import { Bell } from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';

/** Lets a member turn subscription renewal reminders on or off (enabled by default). */
export default function SubscriptionRemindersToggle({ user }) {
  const { refreshUser } = useAuth();
  const [enabled, setEnabled] = useState(user?.subscription_reminders !== false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setEnabled(user?.subscription_reminders !== false);
  }, [user?.subscription_reminders]);

  const toggle = async (next) => {
    setEnabled(next);
    setBusy(true);
    setError('');
    try {
      await base44.auth.updateMe({ subscription_reminders: next });
      await refreshUser();
    } catch (e) {
      setEnabled(!next);
      setError(e.message || 'Could not save the setting.');
    }
    setBusy(false);
  };

  return (
    <div>
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-blue-500/15 text-sky-400">
          <Bell className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-black text-white">Subscription reminders</p>
          <p className="text-xs text-gray-400">
            Get a reminder before the last day of your subscription.
          </p>
        </div>
        <div className="flex flex-shrink-0 items-center gap-2">
          <span className="text-xs font-bold text-gray-300">
            {enabled ? 'Enabled' : 'Disabled'}
          </span>
          <Switch
            checked={enabled}
            onCheckedChange={toggle}
            disabled={busy}
            aria-label="Subscription reminders"
          />
        </div>
      </div>
      {error && <p className="mt-2 text-xs text-red-400">{error}</p>}
    </div>
  );
}