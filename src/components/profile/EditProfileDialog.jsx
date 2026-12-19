import React, { useState } from 'react';
import { Pencil } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

const toItems = (res) => (Array.isArray(res) ? res : res?.items || []);

/** Lets the signed-in member change the name shown in the app and request an email change. */
export default function EditProfileDialog({ user }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const [newEmail, setNewEmail] = useState('');
  const [emailBusy, setEmailBusy] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [emailMessage, setEmailMessage] = useState('');
  const [pending, setPending] = useState(null);

  const openDialog = async () => {
    setName(user?.full_name || '');
    setError('');
    setNewEmail('');
    setEmailError('');
    setEmailMessage('');
    setPending(null);
    setOpen(true);
    if (user?.id) {
      try {
        const res = await base44.entities.EmailChangeRequest.filter(
          { user_id: user.id, status: 'pending' },
          { sort: '-created_date', limit: 1 }
        );
        setPending(toItems(res)[0] || null);
      } catch {
        setPending(null);
      }
    }
  };

  const save = async () => {
    setError('');
    const value = name.trim();
    if (!value) {
      setError('Enter your name.');
      return;
    }
    setBusy(true);
    try {
      await base44.functions.invoke('updateMyProfile', { full_name: value });
      window.location.reload();
    } catch (e) {
      setError(e?.response?.data?.error || e.message || 'Could not save.');
      setBusy(false);
    }
  };

  const requestEmail = async () => {
    setEmailError('');
    setEmailMessage('');
    const value = newEmail.trim();
    if (!value) {
      setEmailError('Enter the new email address.');
      return;
    }
    setEmailBusy(true);
    try {
      const res = await base44.functions.invoke('requestEmailChange', { new_email: value });
      setPending({ old_email: user?.email, new_email: res?.data?.new_email || value });
      setNewEmail('');
      setEmailMessage('Request sent. An administrator will review it soon.');
    } catch (e) {
      setEmailError(e?.response?.data?.error || e.message || 'Could not send the request.');
    }
    setEmailBusy(false);
  };

  return (
    <>
      <button
        type="button"
        onClick={openDialog}
        aria-label="Edit profile"
        title="Edit profile"
        className="inline-flex items-center justify-center rounded-full border border-zinc-700 p-2 text-gray-300 transition hover:border-blue-500 hover:text-sky-300"
      >
        <Pencil className="h-3.5 w-3.5" />
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="w-[calc(100vw-2rem)] max-w-sm border-zinc-800 bg-zinc-900 p-5 text-white">
          <DialogHeader>
            <DialogTitle className="text-lg font-black text-white">Edit profile</DialogTitle>
          </DialogHeader>
          <div className="mt-2">
            <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-gray-400">
              Name shown in the app
            </label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              className="w-full rounded-xl border border-zinc-700 bg-black px-4 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-blue-500 focus:outline-none"
            />
            {error && <p className="mt-2 text-sm text-red-400">{error}</p>}
            <button
              type="button"
              onClick={save}
              disabled={busy}
              className="mt-3 w-full rounded-full bg-blue-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-500 disabled:opacity-50"
            >
              {busy ? 'Saving...' : 'Save name'}
            </button>

            <div className="my-4 border-t border-zinc-800" />

            <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-gray-400">
              Login email
            </label>
            <p className="mb-2 text-sm text-gray-300">{user?.email}</p>
            {pending ? (
              <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs leading-5 text-amber-200">
                Pending request: {pending.old_email} → {pending.new_email}. An administrator must approve it
                before the change takes effect.
              </p>
            ) : (
              <>
                <input
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="New email address"
                  className="w-full rounded-xl border border-zinc-700 bg-black px-4 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-blue-500 focus:outline-none"
                />
                <p className="mt-2 text-xs leading-5 text-gray-400">
                  Your email is your login. After an administrator approves the change, you get new login
                  details at the new address, and your program, results and benchmarks move with you.
                </p>
                {emailError && <p className="mt-2 text-sm text-red-400">{emailError}</p>}
                {emailMessage && <p className="mt-2 text-sm text-emerald-400">{emailMessage}</p>}
                <button
                  type="button"
                  onClick={requestEmail}
                  disabled={emailBusy}
                  className="mt-3 w-full rounded-full border border-blue-500 px-4 py-2.5 text-sm font-bold text-sky-300 hover:bg-blue-500/10 disabled:opacity-50"
                >
                  {emailBusy ? 'Sending...' : 'Request email change'}
                </button>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}