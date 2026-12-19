import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

const toItems = (res) => (Array.isArray(res) ? res : res?.items || []);
const todayISO = () => new Date().toISOString().slice(0, 10);
const addMonth = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  const lastDay = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m, Math.min(d, lastDay))).toISOString().slice(0, 10);
};

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const svc = base44.asServiceRole;
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const token = typeof body.token === 'string' ? body.token.trim() : '';
    if (!token || token.length > 200) {
      return Response.json({ error: 'Invalid invite token' }, { status: 400 });
    }

    const invitesPage = await svc.entities.InviteLink.filter({ token }, { limit: 1 });
    const invite = toItems(invitesPage)[0];
    if (!invite) {
      return Response.json({ error: 'Invite is invalid or revoked' }, { status: 404 });
    }

    const userEmail = (user.email || '').trim().toLowerCase();
    const inviteEmail = (invite.email || '').trim().toLowerCase();
    if (inviteEmail && inviteEmail !== userEmail) {
      return Response.json(
        { error: 'This invite link belongs to a different email address.' },
        { status: 403 }
      );
    }

    const existingPage = await svc.entities.AccessRequest.filter(
      { user_id: user.id },
      { sort: '-created_date', limit: 1 }
    );
    const current = toItems(existingPage)[0] || null;
    if (current && current.status === 'approved') {
      return Response.json({ status: 'approved' });
    }

    if (invite.status !== 'active') {
      return Response.json({ error: 'Invite is invalid or revoked' }, { status: 404 });
    }

    // Invites without an email keep the manual approval flow.
    if (!inviteEmail) {
      const data = {
        user_id: user.id,
        user_email: user.email || '',
        user_name: user.full_name || user.email || '',
        status: 'pending',
        program_id: '',
        invite_id: invite.id,
        invite_label: invite.label || '',
      };
      if (current) {
        await svc.entities.AccessRequest.update(current.id, data);
      } else {
        await svc.entities.AccessRequest.create(data);
      }
      return Response.json({ status: 'pending' });
    }

    // Personal invite: approve access automatically with the invite's program.
    const today = todayISO();
    const data = {
      user_id: user.id,
      user_email: userEmail,
      user_name: user.full_name || userEmail,
      status: 'approved',
      program_id: invite.program_id || '',
      invite_id: invite.id,
      invite_label: invite.label || userEmail,
      approved_date: today,
      next_payment_date: addMonth(today),
    };
    if (current) {
      await svc.entities.AccessRequest.update(current.id, data);
    } else {
      await svc.entities.AccessRequest.create(data);
    }

    const approvals = toItems(
      await svc.entities.AccountApproval.filter(
        { email: userEmail },
        { sort: '-created_date', limit: 1 }
      )
    );
    if (approvals[0]) {
      await svc.entities.AccountApproval.update(approvals[0].id, { status: 'approved' });
    } else {
      await svc.entities.AccountApproval.create({
        email: userEmail,
        full_name: user.full_name || userEmail,
        auth_method: 'invite',
        status: 'approved',
      });
    }

    await svc.entities.InviteLink.update(invite.id, {
      status: 'used',
      used_by: user.id,
      used_date: new Date().toISOString(),
    });

    return Response.json({ status: 'approved' });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}