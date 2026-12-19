import React, { useState } from 'react';
import { KeyRound } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';

const DESKTOP_INPUT =
  'w-full rounded-xl border border-zinc-700 bg-black px-4 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-blue-500 focus:outline-none';
const MOBILE_INPUT =
  'w-full rounded-2xl border border-zinc-800 bg-black/50 px-4 py-3.5 text-base text-white placeholder:text-zinc-500 focus:border-blue-500 focus:outline-none';

export default function ChangePasswordForm({
  onChanged,
  submitLabel = 'Change password',
  variant = 'desktop',
}) {
  const { checkAppState } = useAuth();
  const isMobile = variant === 'mobile';
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const inputClass = isMobile ? MOBILE_INPUT : DESKTOP_INPUT;
  const labelClass = isMobile
    ? 'mb-1.5 block text-xs font-semibold text-gray-400'
    : 'mb-1 block text-xs font-bold uppercase tracking-wide text-gray-400';

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (!currentPassword) {
      setError('Enter your current password.');
      return;
    }
    if (newPassword.length < 8) {
      setError('The new password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('The new passwords do not match.');
      return;
    }
    if (newPassword === currentPassword) {
      setError('The new password must be different from the current one.');
      return;
    }
    setBusy(true);
    try {
      await base44.functions.invoke('changeMyPassword', { currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setSuccess('Password changed.');
      if (checkAppState) await checkAppState();
      if (onChanged) await onChanged();
    } catch (err) {
      setError(err?.response?.data?.error || err?.message || 'Could not change the password.');
    }
    setBusy(false);
  };

  return (
    <form onSubmit={submit} className={isMobile ? 'mt-5 space-y-4' : 'mt-4 space-y-3'}>
      <div>
        <label className={labelClass}>Current password</label>
        <input
          type="password"
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
          autoComplete="current-password"
          placeholder="The password you log in with now"
          className={inputClass}
        />
      </div>
      <div className={isMobile ? 'space-y-4' : 'grid gap-3 sm:grid-cols-2'}>
        <div>
          <label className={labelClass}>New password</label>
          <input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            autoComplete="new-password"
            placeholder="At least 8 characters"
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>Confirm new password</label>
          <input
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            autoComplete="new-password"
            placeholder="Repeat new password"
            className={inputClass}
          />
        </div>
      </div>
      {error && <p className="text-sm text-red-400">{error}</p>}
      {success && <p className="text-sm text-emerald-400">{success}</p>}
      <button
        type="submit"
        disabled={busy}
        className={
          isMobile
            ? 'flex w-full items-center justify-center gap-2 rounded-2xl bg-blue-600 px-5 py-3.5 text-base font-bold text-white transition active:bg-blue-500 disabled:opacity-50'
            : 'inline-flex items-center gap-2 rounded-full bg-blue-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-blue-500 disabled:opacity-50'
        }
      >
        <KeyRound className={isMobile ? 'h-5 w-5' : 'h-4 w-4'} />
        {busy ? 'Saving...' : submitLabel}
      </button>
    </form>
  );
}