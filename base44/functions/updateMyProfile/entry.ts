import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const caller = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!caller) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const fullName = typeof body.full_name === 'string' ? body.full_name.trim().slice(0, 200) : '';
    if (!fullName) return Response.json({ error: 'Enter your name.' }, { status: 400 });

    const svc = base44.asServiceRole;
    await svc.entities.User.update(caller.id, { full_name: fullName });

    await Promise.allSettled([
      svc.entities.AccessRequest.updateMany({ user_id: caller.id }, { $set: { user_name: fullName } }),
      svc.entities.ProgramResult.updateMany({ user_id: caller.id }, { $set: { user_name: fullName } }),
      svc.entities.MemberMax.updateMany({ user_id: caller.id }, { $set: { user_name: fullName } }),
      caller.email
        ? svc.entities.AccountApproval.updateMany(
            { email: (caller.email || '').trim().toLowerCase() },
            { $set: { full_name: fullName } }
          )
        : Promise.resolve(),
    ]);

    return Response.json({ ok: true, full_name: fullName });
  } catch (error) {
    return Response.json({ error: error.message || 'Could not save your name.' }, { status: 500 });
  }
}