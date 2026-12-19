import React, { useState } from 'react';
import { Copy, MessageCircle, Plus, Ban, Check, Trash2 } from 'lucide-react';
import { base44 } from '@/api/base44Client';

function inviteUrl(token) {
  return `${window.location.origin}/competitor-programming?invite=${token}`;
}

function newInviteToken() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return (crypto.randomUUID() + crypto.randomUUID()).replace(/-/g, '').slice(0, 40);
  }
  const bytes = new Uint8Array(20);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

const STATUS_STYLES = {
  active: 'bg-emerald-500/20 text-emerald-300',
  used: 'bg-blue-500/20 text-sky-200',
  revoked: 'bg-zinc-700 text-zinc-300',
};

const STATUS_LABELS = { active: 'Active', used: 'Used', revoked: 'Revoked' };

export default function InvitesManager({ invites, programs = [], onChanged }) {
  const [email, setEmail] = useState('');
  const [programId, setProgramId] = useState('');
  const [copiedId, setCopiedId] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const programName = (id) => programs.find((p) => p.id === id)?.name || '';

  const createInvite = async () => {
    setError('');
    const address = email.trim().toLowerCase();
    if (!address || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) {
      setError('Enter a valid email address.');
      return;
    }
    setBusy(true);
    try {
      await base44.entities.InviteLink.create({
        token: newInviteToken(),
        email: address,
        program_id: programId,
        label: address,
        status: 'active',
      });
      setEmail('');
      await onChanged();
    } catch (e) {
      setError(e.message || 'Could not create the invite.');
    }
    setBusy(false);
  };

  const revoke = async (invite) => {
    if (!window.confirm('Revoke this invite? The link will stop working.')) return;
    setError('');
    try {
      await base44.entities.InviteLink.update(invite.id, { status: 'revoked' });
      await onChanged();
    } catch (e) {
      setError(e.message || 'Could not revoke the invite.');
    }
  };

  const deleteInvite = async (invite) => {
    const label = invite.email || invite.label || 'this invite';
    if (!window.confirm(`Delete the invite for ${label}? This cannot be undone.`)) return;
    setError('');
    try {
      await base44.entities.InviteLink.delete(invite.id);
      await onChanged();
    } catch (e) {
      setError(e.message || 'Could not delete the invite.');
    }
  };

  const copy = async (invite) => {
    try {
      await navigator.clipboard.writeText(inviteUrl(invite.token));
      setCopiedId(invite.id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      setError('Could not copy automatically. Select the link and copy it manually.');
    }
  };

  const shareWhatsApp = (invite) => {
    const text = `Hi! You have been invited to the CrossFit Unbroken Spirit training program. Create your account here: ${inviteUrl(invite.token)}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
        <h3 className="text-lg font-black">Create invite link</h3>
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
      </div>

      <div className="space-y-3">
        {invites.length === 0 && (
          <p className="text-sm text-gray-400">No invites yet.</p>
        )}
        {invites.map((invite) => {
          const active = invite.status === 'active';
          const status = invite.status || 'active';
          const program = programName(invite.program_id);
          return (
            <div
              key={invite.id}
              className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-bold text-white">{invite.email || invite.label || 'Member'}</p>
                  {program && (
                    <span className="rounded-full border border-zinc-700 px-2 py-0.5 text-xs font-bold text-gray-300">
                      {program}
                    </span>
                  )}
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                      STATUS_STYLES[status] || STATUS_STYLES.revoked
                    }`}
                  >
                    {STATUS_LABELS[status] || status}
                  </span>
                </div>
                {active && (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => copy(invite)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 px-3 py-1.5 text-xs font-bold text-gray-200 hover:border-blue-500 hover:text-sky-300"
                    >
                      {copiedId === invite.id ? (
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
                      onClick={() => shareWhatsApp(invite)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      Send on WhatsApp
                    </button>
                    <button
                      type="button"
                      onClick={() => revoke(invite)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-red-500/40 px-3 py-1.5 text-xs font-bold text-red-300 hover:bg-red-500/10"
                    >
                      <Ban className="h-3.5 w-3.5" />
                      Revoke
                    </button>
                  </div>
                )}
                {status === 'revoked' && (
                  <button
                    type="button"
                    onClick={() => deleteInvite(invite)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-red-500/40 px-3 py-1.5 text-xs font-bold text-red-300 hover:bg-red-500/10"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                )}
              </div>
              {active && (
                <p className="mt-2 break-all text-xs text-gray-400">{inviteUrl(invite.token)}</p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}