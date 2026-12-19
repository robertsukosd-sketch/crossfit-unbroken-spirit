import React, { useState } from 'react';
import { UserPlus, Wand2, ChevronDown, ChevronUp, Info } from 'lucide-react';
import { base44 } from '@/api/base44Client';

const inputClass =
  'w-full rounded-xl border border-zinc-700 bg-black px-4 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-blue-500 focus:outline-none';

function generatePassword() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
  const values = new Uint32Array(12);
  crypto.getRandomValues(values);
  return Array.from(values, (v) => chars[v % chars.length]).join('');
}

export default function CreateMemberAccount({ programs, onCreated }) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [programId, setProgramId] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [open, setOpen] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (!email.trim()) {
      setError('Enter the email address.');
      return;
    }
    if (password.length < 8) {
      setError('The password must be at least 8 characters.');
      return;
    }
    setBusy(true);
    try {
      const res = await base44.functions.invoke('createMemberAccount', {
        email: email.trim(),
        full_name: fullName.trim(),
        password,
        program_id: programId,
      });
      const createdEmail = res.data?.email || email.trim();
      setSuccess(
        `Account created for ${createdEmail}. Send the access details with the "Email access details" button in the "Approved accounts" list below.`
      );
      setFullName('');
      setEmail('');
      setPassword('');
      setProgramId('');
      if (onCreated) await onCreated();
    } catch (err) {
      setError(err?.response?.data?.error || err?.message || 'Could not create the account.');
    }
    setBusy(false);
  };

  return (
    <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-start gap-3 text-left"
      >
        <UserPlus className="mt-0.5 h-5 w-5 flex-shrink-0 text-sky-400" />
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <h3 className="text-lg font-black">Create member account</h3>
          <span
            title="Create an account with an email and a temporary password. The member will have to change the password at first login."
            aria-label="Create an account with an email and a temporary password. The member will have to change the password at first login."
            className="inline-flex flex-shrink-0 text-gray-400"
          >
            <Info className="h-4 w-4" />
          </span>
        </div>
        <span className="mt-0.5 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full border border-zinc-700 text-gray-300">
          {open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </span>
      </button>

      {open && (
      <form onSubmit={submit} className="mt-4 space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-gray-400">
              Full name
            </label>
            <input
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Andrei Popescu"
              className={inputClass}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-gray-400">
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="membru@email.ro"
              className={inputClass}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-gray-400">
              Temporary password
            </label>
            <div className="flex gap-2">
              <input
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                className={inputClass}
              />
              <button
                type="button"
                onClick={() => setPassword(generatePassword())}
                title="Generate a password"
                className="inline-flex flex-shrink-0 items-center gap-1.5 rounded-xl border border-zinc-700 px-3 text-xs font-bold text-gray-200 hover:border-blue-500 hover:text-sky-300"
              >
                <Wand2 className="h-3.5 w-3.5" />
                Generate
              </button>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-gray-400">
              Program (optional)
            </label>
            <select
              value={programId}
              onChange={(e) => setProgramId(e.target.value)}
              className={inputClass}
            >
              <option value="">No program assigned</option>
              {programs.filter((p) => p.is_active).map((program) => (
                <option key={program.id} value={program.id}>
                  {program.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {error && <p className="text-sm text-red-400">{error}</p>}
        {success && <p className="text-sm text-emerald-400">{success}</p>}

        <button
          type="submit"
          disabled={busy}
          className="inline-flex items-center gap-2 rounded-full bg-blue-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-blue-500 disabled:opacity-50"
        >
          <UserPlus className="h-4 w-4" />
          {busy ? 'Creating...' : 'Create account'}
        </button>
      </form>
      )}
    </section>
  );
}