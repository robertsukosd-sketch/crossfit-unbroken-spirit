import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const token = typeof body.token === 'string' ? body.token.trim() : '';
    if (!token || token.length > 200) {
      return Response.json({ error: 'Invalid invite token' }, { status: 400 });
    }

    const existingPage = await base44.asServiceRole.entities.AccessRequest.filter(
      { user_id: user.id },
      { sort: '-created_date', limit: 1 }
    );
    const current = existingPage.items?.[0] || null;

    if (current && (current.status === 'approved' || current.status === 'pending')) {
      return Response.json({ status: current.status });
    }

    const invitesPage = await base44.asServiceRole.entities.InviteLink.filter(
      { token, status: 'active' },
      { limit: 1 }
    );
    const invite = invitesPage.items?.[0];
    if (!invite) {
      return Response.json({ error: 'Invite is invalid or revoked' }, { status: 404 });
    }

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
      await base44.asServiceRole.entities.AccessRequest.update(current.id, data);
    } else {
      await base44.asServiceRole.entities.AccessRequest.create(data);
    }

    return Response.json({ status: 'pending' });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}