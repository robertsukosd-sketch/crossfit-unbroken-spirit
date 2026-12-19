import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

const ALLOWED_ROLES = ['admin', 'user'];

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const caller = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!caller) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (caller.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const body = await req.json().catch(() => ({}));
    const userId = typeof body.user_id === 'string' ? body.user_id.trim() : '';
    const role = typeof body.role === 'string' ? body.role.trim() : '';
    if (!userId) return Response.json({ error: 'user_id is required.' }, { status: 400 });
    if (!ALLOWED_ROLES.includes(role)) {
      return Response.json({ error: 'Invalid role.' }, { status: 400 });
    }
    if (userId === caller.id) {
      return Response.json({ error: 'You cannot change your own role.' }, { status: 400 });
    }

    const target = await base44.asServiceRole.entities.User.get(userId).catch((e) =>
      e.status === 404 ? null : Promise.reject(e)
    );
    if (!target) return Response.json({ error: 'Member not found.' }, { status: 404 });

    await base44.asServiceRole.entities.User.update(userId, { role });
    return Response.json({ ok: true, user_id: userId, role });
  } catch (error) {
    return Response.json({ error: error.message || 'Could not update the role.' }, { status: 500 });
  }
}