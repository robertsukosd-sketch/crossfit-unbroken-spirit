import React, { useState } from 'react';
import { Copy, MessageCircle, Plus, Ban, Check } from 'lucide-react';
import { base44 } from '@/api/base44Client';

function inviteUrl(token) {
  return `${window.location.origin}/program?invite=${token}`;
}

function newInviteToken() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return (crypto.randomUUID() + crypto.randomUUID()).replace(/-/g, '').slice(0, 40);
  }
  const bytes = new Uint8Array(20);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export default function InvitesManager({ invites, onChanged }) {
  const [label, setLabel] = useState('');
  const [copiedId, setCopiedId] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const createInvite = async () => {
    setBusy(true);
    setError('');
    try {
      const token = newInviteToken();
      await base44.entities.InviteLink.create({
        token,
        label: label.trim() || 'Member',
        status: 'active',
      });
      setLabel('');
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
        <p className="mt-1 text-sm text-gray-400">
          The link can be sent on WhatsApp. The person logs in or creates an account, then the request comes to you for approval.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <input
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="For who (e.g. Andrei, 7:00 class)"
            className="min-w-[220px] flex-1 rounded-xl border border-zinc-700 bg-black px-4 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-blue-500 focus:outline-none"
          />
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
          return (
            <div
              key={invite.id}
              className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <p className="font-bold text-white">{invite.label || 'Member'}</p>
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                      active
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-zinc-700 text-zinc-300'
                    }`}
                  >
                    {active ? 'Active' : 'Revoked'}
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