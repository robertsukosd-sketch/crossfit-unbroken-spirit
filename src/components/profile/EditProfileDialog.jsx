import React, { useState } from 'react';
import { Pencil } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

/** Lets the signed-in member change the name shown in the app. */
export default function EditProfileDialog({ user }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const openDialog = () => {
    setName(user?.full_name || '');
    setError('');
    setOpen(true);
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

  return (
    <>
      <button
        type="button"
        onClick={openDialog}
        aria-label="Edit name"
        title="Edit name"
        className="inline-flex items-center justify-center rounded-full border border-zinc-700 p-2 text-gray-300 transition hover:border-blue-500 hover:text-sky-300"
      >
        <Pencil className="h-3.5 w-3.5" />
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="w-[calc(100vw-2rem)] max-w-sm border-zinc-800 bg-zinc-900 p-5 text-white">
          <DialogHeader>
            <DialogTitle className="text-lg font-black text-white">Edit name</DialogTitle>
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
            <p className="mt-3 text-xs leading-5 text-gray-400">
              Your login email ({user?.email}) cannot be changed here.
            </p>
            {error && <p className="mt-2 text-sm text-red-400">{error}</p>}
            <button
              type="button"
              onClick={save}
              disabled={busy}
              className="mt-4 w-full rounded-full bg-blue-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-500 disabled:opacity-50"
            >
              {busy ? 'Saving...' : 'Save'}
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}