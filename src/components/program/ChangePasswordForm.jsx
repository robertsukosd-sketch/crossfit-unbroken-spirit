import React, { useState } from 'react';
import { KeyRound } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';

const inputClass =
  'w-full rounded-xl border border-zinc-700 bg-black px-4 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-blue-500 focus:outline-none';

export default function ChangePasswordForm({ onChanged, submitLabel = 'Schimbă parola' }) {
  const { checkAppState } = useAuth();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (!currentPassword) {
      setError('Introdu parola actuală.');
      return;
    }
    if (newPassword.length < 8) {
      setError('Parola nouă trebuie să aibă cel puțin 8 caractere.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Parolele noi nu coincid.');
      return;
    }
    if (newPassword === currentPassword) {
      setError('Parola nouă trebuie să fie diferită de parola actuală.');
      return;
    }
    setBusy(true);
    try {
      await base44.functions.invoke('changeMyPassword', { currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setSuccess('Parola a fost schimbată.');
      if (checkAppState) await checkAppState();
      if (onChanged) await onChanged();
    } catch (err) {
      setError(err?.response?.data?.error || err?.message || 'Nu am putut schimba parola.');
    }
    setBusy(false);
  };

  return (
    <form onSubmit={submit} className="mt-4 space-y-3">
      <div>
        <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-gray-400">
          Parola actuală
        </label>
        <input
          type="password"
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
          autoComplete="current-password"
          placeholder="Parola cu care te autentifici acum"
          className={inputClass}
        />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-gray-400">
            Parola nouă
          </label>
          <input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            autoComplete="new-password"
            placeholder="Minim 8 caractere"
            className={inputClass}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-gray-400">
            Confirmă parola nouă
          </label>
          <input
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            autoComplete="new-password"
            placeholder="Repetă parola nouă"
            className={inputClass}
          />
        </div>
      </div>
      {error && <p className="text-sm text-red-400">{error}</p>}
      {success && <p className="text-sm text-emerald-400">{success}</p>}
      <button
        type="submit"
        disabled={busy}
        className="inline-flex items-center gap-2 rounded-full bg-blue-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-blue-500 disabled:opacity-50"
      >
        <KeyRound className="h-4 w-4" />
        {busy ? 'Se salvează...' : submitLabel}
      </button>
    </form>
  );
}