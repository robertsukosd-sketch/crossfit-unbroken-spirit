import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

const toItems = (res) => (Array.isArray(res) ? res : res?.items || []);

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const caller = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!caller) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (caller.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const body = await req.json().catch(() => ({}));
    const userId = typeof body.user_id === 'string' ? body.user_id.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    if (!userId && !email) {
      return Response.json({ error: 'user_id or email is required.' }, { status: 400 });
    }

    const svc = base44.asServiceRole;
    let user = null;
    if (userId) {
      user = await svc.entities.User.get(userId).catch((e) =>
        e.status === 404 ? null : Promise.reject(e)
      );
    }
    if (!user && email) {
      const users = toItems(await svc.entities.User.list());
      user = users.find((u) => (u.email || '').trim().toLowerCase() === email) || null;
    }
    if (user && user.id === caller.id) {
      return Response.json({ error: 'You cannot delete your own account.' }, { status: 400 });
    }
    if (user && user.role === 'admin') {
      return Response.json({ error: "You cannot delete an administrator's account." }, { status: 400 });
    }

    const targetId = user?.id || userId;
    const targetEmail = (user?.email || email).trim().toLowerCase();

    const queries = [];
    if (targetId) {
      queries.push(svc.entities.ProgramResult.deleteMany({ user_id: targetId }));
      queries.push(svc.entities.MemberMax.deleteMany({ user_id: targetId }));
      queries.push(svc.entities.AccessRequest.deleteMany({ user_id: targetId }));
    }
    if (targetEmail) {
      queries.push(svc.entities.AccessRequest.deleteMany({ user_email: targetEmail }));
      queries.push(svc.entities.AccountApproval.deleteMany({ email: targetEmail }));
    }
    const outcomes = await Promise.allSettled(queries);
    const failed = outcomes.find((o) => o.status === 'rejected');
    if (failed) {
      return Response.json(
        { error: failed.reason?.message || 'Could not delete all member data.' },
        { status: 500 }
      );
    }

    if (targetId) {
      await svc.entities.User.delete(targetId).catch((e) =>
        e.status === 404 ? null : Promise.reject(e)
      );
    }

    return Response.json({ ok: true });
  } catch (error) {
    return Response.json({ error: error.message || 'Could not delete the member.' }, { status: 500 });
  }
}