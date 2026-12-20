import React, { useEffect, useMemo, useState } from 'react';
import { Pencil, Check, X, Ban, Trash2, Send, Link2, Euro, Shield, ShieldCheck, KeyRound } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { addCalendarMonth, formatMembershipDate, membershipEnd } from '@/lib/membership';
import { SITE_URL } from '@/components/config';
import TableActionButton from './TableActionButton';

const toItems = (res) => (Array.isArray(res) ? res : res?.items || []);
const sliceDate = (value) => String(value || '').slice(0, 10);

function newInviteToken() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return (crypto.randomUUID() + crypto.randomUUID()).replace(/-/g, '').slice(0, 40);
  }
  const bytes = new Uint8Array(20);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

/** Admin table of approved members with editable membership dates. */
export default function MembersTable({ requests, programs, onChanged }) {
  const [usersMap, setUsersMap] = useState({});
  const [approvalsMap, setApprovalsMap] = useState({});
  const [sendingId, setSendingId] = useState('');
  const [copiedId, setCopiedId] = useState('');
  const [currentUserId, setCurrentUserId] = useState('');
  const [editingId, setEditingId] = useState('');
  const [draft, setDraft] = useState({ approved_date: '', next_payment_date: '' });
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;
    base44.entities.User.list()
      .then((res) => {
        const map = {};
        toItems(res).forEach((u) => {
          map[(u.email || '').trim().toLowerCase()] = {
            id: u.id,
            role: u.role || 'user',
            created_date: u.created_date || '',
          };
        });
        if (active) setUsersMap(map);
      })
      .catch(() => {});
    base44.auth
      .me()
      .then((u) => {
        if (active) setCurrentUserId(u?.id || '');
      })
      .catch(() => {});
    base44.entities.AccountApproval.list({ sort: '-created_date', limit: 500 })
      .then((res) => {
        const map = {};
        toItems(res).forEach((a) => {
          const key = (a.email || '').trim().toLowerCase();
          if (key && (!map[key] || (a.created_date || '') > (map[key].created_date || ''))) {
            map[key] = a;
          }
        });
        if (active) setApprovalsMap(map);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const copyProgramLink = async (request) => {
    const email = (request.user_email || '').trim().toLowerCase();
    if (!email) return;
    setBusyId(request.id);
    setError('');
    try {
      const programId = request.program_id || '';
      const existing = toItems(
        await base44.entities.InviteLink.filter({ email, status: 'active' }, { limit: 1 })
      )[0];
      let invite = existing;
      if (invite && (invite.program_id || '') !== programId) {
        invite = await base44.entities.InviteLink.update(invite.id, { program_id: programId });
      }
      if (!invite) {
        invite = await base44.entities.InviteLink.create({
          token: newInviteToken(),
          email,
          program_id: programId,
          label: request.user_name || email,
          status: 'active',
        });
      }
      const url = `${SITE_URL}/competitor-programming?invite=${invite.token}`;
      await navigator.clipboard.writeText(url);
      setCopiedId(request.id);
      setTimeout(() => setCopiedId(''), 1800);
    } catch (e) {
      setError(e.message || 'Could not copy the personal link.');
    }
    setBusyId('');
  };

  const sendCredentials = async (request, approval) => {
    setSendingId(request.id);
    setError('');
    try {
      await base44.functions.invoke('sendMemberCredentials', { email: approval.email });
      const key = (approval.email || '').trim().toLowerCase();
      setApprovalsMap((prev) => ({
        ...prev,
        [key]: { ...approval, credentials_sent: true, credentials_sent_date: new Date().toISOString() },
      }));
    } catch (e) {
      setError(e?.response?.data?.error || e.message || 'Could not send the access details.');
    }
    setSendingId('');
  };

  const sendPasswordReset = async (request) => {
    const email = (request.user_email || '').trim().toLowerCase();
    if (!email) return;
    if (!window.confirm(`Send a password reset email to ${email}?`)) return;
    setBusyId(request.id);
    setError('');
    setNotice('');
    try {
      await base44.functions.invoke('sendMemberPasswordReset', { email });
      setNotice(`Password reset email sent to ${email}.`);
    } catch (e) {
      setError(e?.response?.data?.error || e.message || 'Could not send the reset email.');
    }
    setBusyId('');
  };

  const toggleAdmin = async (request, memberUser) => {
    const nextRole = memberUser.role === 'admin' ? 'user' : 'admin';
    const label = request.user_name || request.user_email;
    const question =
      nextRole === 'admin'
        ? `Give ${label} administrator access in the app?`
        : `Remove administrator access from ${label}?`;
    if (!window.confirm(question)) return;
    setBusyId(request.id);
    setError('');
    try {
      await base44.functions.invoke('setMemberRole', {
        user_id: memberUser.id,
        role: nextRole,
      });
      const key = (request.user_email || '').trim().toLowerCase();
      setUsersMap((prev) => ({ ...prev, [key]: { ...memberUser, role: nextRole } }));
    } catch (e) {
      setError(e?.response?.data?.error || e.message || 'Could not update the role.');
    }
    setBusyId('');
  };

  const rows = useMemo(
    () =>
      [...requests].sort((a, b) =>
        (a.user_name || a.user_email || '').localeCompare(b.user_name || b.user_email || '', 'en')
      ),
    [requests]
  );

  const update = async (id, data) => {
    setBusyId(id);
    setError('');
    try {
      await base44.entities.AccessRequest.update(id, data);
      await onChanged();
      setBusyId('');
      return true;
    } catch (e) {
      setError(e.message || 'Could not save.');
      setBusyId('');
      return false;
    }
  };

  const startEdit = (request) => {
    setEditingId(request.id);
    setError('');
    setDraft({
      approved_date: sliceDate(request.approved_date),
      next_payment_date: membershipEnd(request),
    });
  };

  const saveEdit = async (request) => {
    const ok = await update(request.id, {
      approved_date: draft.approved_date,
      next_payment_date: draft.next_payment_date,
    });
    if (ok) setEditingId('');
  };

  const extendMonth = async (request) => {
    const next = addCalendarMonth(membershipEnd(request));
    if (!next) {
      setError('Could not extend the membership.');
      return;
    }
    await update(request.id, { next_payment_date: next });
  };

  const revoke = async (request) => {
    const label = request.user_name || request.user_email;
    if (!window.confirm(`Revoke access for ${label}?`)) return;
    const ok = await update(request.id, { status: 'rejected', program_id: '' });
    if (!ok) return;
    const key = (request.user_email || '').trim().toLowerCase();
    const approval = approvalsMap[key];
    if (approval) {
      try {
        await base44.entities.AccountApproval.update(approval.id, { status: 'rejected' });
        setApprovalsMap((prev) => ({ ...prev, [key]: { ...approval, status: 'rejected' } }));
      } catch (e) {
        setError(e.message || 'Could not revoke access.');
      }
    }
  };

  const deleteMember = async (request, memberUser) => {
    const label = request.user_name || request.user_email;
    if (
      !window.confirm(
        `Delete ${label}? This permanently removes the account, email, results and access.`
      )
    ) {
      return;
    }
    setBusyId(request.id);
    setError('');
    try {
      await base44.functions.invoke('deleteMember', {
        user_id: memberUser?.id || request.user_id || '',
        email: request.user_email || '',
      });
      if (memberUser?.id === currentUserId) {
        base44.auth.logout(window.location.href);
        return;
      }
      await onChanged();
    } catch (e) {
      setError(e?.response?.data?.error || e.message || 'Could not delete the member.');
    }
    setBusyId('');
  };

  if (rows.length === 0) {
    return <p className="text-sm text-gray-400">No approved members yet.</p>;
  }

  return (
    <div>
      {error && <p className="mb-2 text-sm text-red-400">{error}</p>}
      {notice && <p className="mb-2 text-sm text-emerald-300">{notice}</p>}
      <div className="overflow-x-auto rounded-2xl border border-zinc-800">
        <table className="block w-full border-collapse text-xs sm:table sm:min-w-[840px]">
          <thead className="hidden sm:table-header-group">
            <tr className="bg-zinc-900/80 text-left">
              {[
                'Member',
                'Email',
                'Created',
                'Program',
                'Start',
                'Next payment',
                'Admin',
                '',
              ].map((label) => (
                <th
                  key={label}
                  className="whitespace-nowrap px-1.5 py-2 text-[11px] font-bold uppercase tracking-wide text-sky-300"
                >
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="block sm:table-row-group">
            {rows.map((request) => {
              const editing = editingId === request.id;
              const memberUser = usersMap[(request.user_email || '').trim().toLowerCase()];
              const approval = approvalsMap[(request.user_email || '').trim().toLowerCase()];
              const canSendCredentials = Boolean(approval?.temporary_password);
              const created = memberUser?.created_date;
              const validity = membershipEnd(request);
              const adminButton = memberUser ? (
                <TableActionButton
                  label={
                    memberUser.id === currentUserId
                      ? 'Cannot change your own role'
                      : memberUser.role === 'admin'
                        ? 'Remove admin'
                        : 'Make admin'
                  }
                  onClick={() => toggleAdmin(request, memberUser)}
                  disabled={busyId === request.id || memberUser.id === currentUserId}
                  tone={memberUser.role === 'admin' ? 'primary' : 'default'}
                >
                  {memberUser.role === 'admin' ? (
                    <ShieldCheck className="h-3.5 w-3.5" />
                  ) : (
                    <Shield className="h-3.5 w-3.5" />
                  )}
                </TableActionButton>
              ) : null;
              return (
                <tr
                  key={request.id}
                  className="grid grid-cols-2 gap-x-3 gap-y-2 border-t border-zinc-800 px-2.5 py-2.5 align-middle first:border-t-0 sm:table-row sm:gap-0 sm:px-0 sm:py-0 sm:first:border-t"
                >
                  <td className="col-span-2 px-0 py-0 font-bold text-white sm:table-cell sm:max-w-[150px] sm:px-1.5 sm:py-2.5">
                    <span
                      className="block text-sm sm:truncate"
                      title={request.user_name || request.user_email || ''}
                    >
                      {request.user_name || request.user_email || '—'}
                    </span>
                  </td>
                  <td className="col-span-2 px-0 py-0 text-gray-300 sm:table-cell sm:px-1.5 sm:py-2.5">
                    <span
                      className="block break-all sm:max-w-[170px] sm:truncate"
                      title={request.user_email || ''}
                    >
                      {request.user_email || '—'}
                    </span>
                  </td>
                  <td className="px-0 py-0 text-gray-300 sm:table-cell sm:whitespace-nowrap sm:px-1.5 sm:py-2.5">
                    <span className="block text-[10px] font-bold uppercase tracking-wide text-sky-300 sm:hidden">
                      Created
                    </span>
                    {formatMembershipDate(created)}
                  </td>
                  <td className="px-0 py-0 sm:table-cell sm:px-1.5 sm:py-2.5">
                    <span className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-sky-300 sm:hidden">
                      Program
                    </span>
                    <select
                      value={request.program_id || ''}
                      onChange={(e) => update(request.id, { program_id: e.target.value })}
                      disabled={busyId === request.id}
                      className="w-full rounded-lg border border-zinc-700 bg-black px-1.5 py-1 text-xs text-white focus:border-blue-500 focus:outline-none sm:w-auto sm:max-w-[130px]"
                    >
                      <option value="">No program</option>
                      {programs
                        .filter((p) => p.is_active || p.id === request.program_id)
                        .map((program) => (
                          <option key={program.id} value={program.id}>
                            {program.name}
                          </option>
                        ))}
                    </select>
                  </td>
                  <td className="px-0 py-0 text-gray-200 sm:table-cell sm:whitespace-nowrap sm:px-1.5 sm:py-2.5">
                    <span className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-sky-300 sm:hidden">
                      Start
                    </span>
                    {editing ? (
                      <input
                        type="date"
                        value={draft.approved_date}
                        onChange={(e) =>
                          setDraft((prev) => ({ ...prev, approved_date: e.target.value }))
                        }
                        className="w-full rounded-lg border border-zinc-700 bg-black px-2 py-1.5 text-xs text-white focus:border-blue-500 focus:outline-none sm:w-auto"
                      />
                    ) : (
                      formatMembershipDate(request.approved_date)
                    )}
                  </td>
                  <td className="px-0 py-0 text-gray-200 sm:table-cell sm:whitespace-nowrap sm:px-1.5 sm:py-2.5">
                    <span className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-sky-300 sm:hidden">
                      Next payment
                    </span>
                    {editing ? (
                      <input
                        type="date"
                        value={draft.next_payment_date}
                        onChange={(e) =>
                          setDraft((prev) => ({ ...prev, next_payment_date: e.target.value }))
                        }
                        aria-label="Next payment"
                        className="w-full rounded-lg border border-zinc-700 bg-black px-2 py-1.5 text-xs text-white focus:border-blue-500 focus:outline-none sm:w-auto"
                      />
                    ) : (
                      formatMembershipDate(validity)
                    )}
                  </td>
                  <td className="hidden px-0 py-0 sm:table-cell sm:whitespace-nowrap sm:px-1.5 sm:py-2.5">
                    {memberUser ? adminButton : <span className="text-xs text-gray-500">—</span>}
                  </td>
                  <td className="col-span-2 px-0 py-0 sm:table-cell sm:px-1.5 sm:py-2.5">
                    <div className="flex flex-wrap items-center justify-end gap-1">
                      {adminButton && <span className="sm:hidden">{adminButton}</span>}
                      {editing ? (
                        <>
                          <TableActionButton
                            label="Save dates"
                            tone="primary"
                            onClick={() => saveEdit(request)}
                            disabled={busyId === request.id}
                          >
                            <Check className="h-3.5 w-3.5" />
                          </TableActionButton>
                          <TableActionButton
                            label="Cancel"
                            onClick={() => setEditingId('')}
                          >
                            <X className="h-3.5 w-3.5" />
                          </TableActionButton>
                        </>
                      ) : (
                        <>
                          <TableActionButton
                            label="Copy program link"
                            onClick={() => copyProgramLink(request)}
                            disabled={busyId === request.id}
                          >
                            {copiedId === request.id ? (
                              <Check className="h-3.5 w-3.5 text-emerald-300" />
                            ) : (
                              <Link2 className="h-3.5 w-3.5" />
                            )}
                          </TableActionButton>
                          {canSendCredentials && (
                            <TableActionButton
                              label={
                                approval.credentials_sent
                                  ? 'Resend access details'
                                  : 'Email access details'
                              }
                              tone="success"
                              onClick={() => sendCredentials(request, approval)}
                              disabled={busyId === request.id || sendingId === request.id}
                            >
                              <Send className="h-3.5 w-3.5" />
                            </TableActionButton>
                          )}
                          <TableActionButton
                            label="Send password reset email"
                            onClick={() => sendPasswordReset(request)}
                            disabled={busyId === request.id}
                          >
                            <KeyRound className="h-3.5 w-3.5" />
                          </TableActionButton>
                          <TableActionButton
                            label="Edit dates"
                            onClick={() => startEdit(request)}
                            disabled={busyId === request.id}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </TableActionButton>
                          <TableActionButton
                            label="Extend 1 month"
                            tone="success"
                            onClick={() => extendMonth(request)}
                            disabled={busyId === request.id}
                          >
                            <Euro className="h-3.5 w-3.5" />
                          </TableActionButton>
                          <TableActionButton
                            label="Revoke access"
                            tone="danger"
                            onClick={() => revoke(request)}
                            disabled={busyId === request.id}
                          >
                            <Ban className="h-3.5 w-3.5" />
                          </TableActionButton>
                          <TableActionButton
                            label="Delete member"
                            tone="danger"
                            onClick={() => deleteMember(request, memberUser)}
                            disabled={busyId === request.id}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </TableActionButton>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}