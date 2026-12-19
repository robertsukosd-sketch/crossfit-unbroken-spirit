import React, { useState } from 'react';
import { Copy, MessageCircle, Plus, Check, Ticket, ChevronDown, ChevronUp } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { SITE_URL } from '@/components/config';

function inviteUrl(token) {
  return `${SITE_URL}/competitor-programming?invite=${token}`;
}

function newInviteToken() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return (crypto.randomUUID() + crypto.randomUUID()).replace(/-/g, '').slice(0, 40);
  }
  const bytes = new Uint8Array(20);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

/** Creates a personal invite link for a new member (collapsible form). */
export default function InvitesManager({ programs = [], onChanged }) {
  const [email, setEmail] = useState('');
  const [programId, setProgramId] = useState('');
  const [created, setCreated] = useState(null);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(false);

  const createInvite = async () => {
    setError('');
    const address = email.trim().toLowerCase();
    if (!address || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) {
      setError('Enter a valid email address.');
      return;
    }
    setBusy(true);
    try {
      const invite = await base44.entities.InviteLink.create({
        token: newInviteToken(),
        email: address,
        program_id: programId,
        label: address,
        status: 'active',
      });
      setCreated(invite);
      setCopied(false);
      setEmail('');
      if (onChanged) await onChanged();
    } catch (e) {
      setError(e.message || 'Could not create the invite.');
    }
    setBusy(false);
  };

  const copy = async () => {
    if (!created) return;
    try {
      await navigator.clipboard.writeText(inviteUrl(created.token));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setError('Could not copy automatically. Select the link and copy it manually.');
    }
  };

  const shareWhatsApp = () => {
    if (!created) return;
    const text = `Hi! You have been invited to the CrossFit Unbroken Spirit training program. Create your account here: ${inviteUrl(created.token)}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center gap-3 text-left"
      >
        <Ticket className="h-5 w-5 flex-shrink-0 text-sky-400" />
        <h3 className="min-w-0 flex-1 text-lg font-black">Send invite</h3>
        <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full border border-zinc-700 text-gray-300">
          {open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </span>
      </button>

      {open && (
        <>
          <div className="mt-4 flex flex-wrap gap-3">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email address (e.g. member@email.ro)"
              className="min-w-[220px] flex-1 rounded-xl border border-zinc-700 bg-black px-4 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-blue-500 focus:outline-none"
            />
            <select
              value={programId}
              onChange={(e) => setProgramId(e.target.value)}
              className="min-w-[180px] rounded-xl border border-zinc-700 bg-black px-4 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
            >
              <option value="">No program</option>
              {programs
                .filter((p) => p.is_active)
                .map((program) => (
                  <option key={program.id} value={program.id}>
                    {program.name}
                  </option>
                ))}
            </select>
            <button
              type="button"
              onClick={createInvite}
              disabled={busy}
              className="inline-flex items-center gap-2 rounded-full bg-blue-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-blue-500 disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              {busy ? 'Creating...' : 'Generate link'}
            </button>
          </div>
          {error && <p className="mt-3 text-sm text-red-400">{error}</p>}

          {created && (
            <div className="mt-4 rounded-2xl border border-zinc-800 bg-black/40 p-4">
              <p className="text-sm font-bold text-white">{created.email}</p>
              <p className="mt-1 break-all text-xs text-gray-400">{inviteUrl(created.token)}</p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={copy}
                  className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 px-3 py-1.5 text-xs font-bold text-gray-200 hover:border-blue-500 hover:text-sky-300"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={shareWhatsApp}
                  className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  Send on WhatsApp
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}