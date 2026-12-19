import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const toItems = (res) => (Array.isArray(res) ? res : res?.items || []);
const norm = (v) => (v || '').trim().toLowerCase();

const randomPassword = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  let out = '';
  for (const b of bytes) out += chars[b % chars.length];
  return out;
};

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const caller = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!caller) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (caller.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const body = await req.json().catch(() => ({}));
    const requestId = typeof body.request_id === 'string' ? body.request_id.trim() : '';
    const action = body.action === 'approve' ? 'approve' : body.action === 'reject' ? 'reject' : '';
    if (!requestId || !action) {
      return Response.json({ error: 'request_id and action are required.' }, { status: 400 });
    }

    const svc = base44.asServiceRole;
    const changeRequest = await svc.entities.EmailChangeRequest.get(requestId).catch((e) =>
      e.status === 404 ? null : Promise.reject(e)
    );
    if (!changeRequest) return Response.json({ error: 'Request not found.' }, { status: 404 });
    if (changeRequest.status !== 'pending') {
      return Response.json({ error: 'This request was already handled.' }, { status: 400 });
    }

    const now = new Date().toISOString();

    if (action === 'reject') {
      await svc.entities.EmailChangeRequest.update(requestId, { status: 'rejected', processed_date: now });
      return Response.json({ ok: true });
    }

    const newEmail = norm(changeRequest.new_email);
    if (!newEmail || newEmail.length > 254 || !EMAIL_RE.test(newEmail)) {
      return Response.json({ error: 'The requested email address is not valid.' }, { status: 400 });
    }

    const oldUser = await svc.entities.User.get(changeRequest.user_id).catch((e) =>
      e.status === 404 ? null : Promise.reject(e)
    );
    if (!oldUser) {
      return Response.json({ error: "The member's account no longer exists." }, { status: 404 });
    }
    const oldEmail = norm(oldUser.email);
    if (newEmail === oldEmail) {
      return Response.json({ error: 'The member already uses this email address.' }, { status: 400 });
    }

    const users = toItems(await svc.entities.User.list());
    if (users.some((u) => norm(u.email) === newEmail)) {
      return Response.json({ error: 'An account with this email address already exists.' }, { status: 409 });
    }

    const fullName = oldUser.full_name || changeRequest.user_name || newEmail;
    const tempPassword = randomPassword();

    try {
      await base44.auth.register({ email: newEmail, password: tempPassword });
    } catch (e) {
      const msg = e?.response?.data?.message || e?.response?.data?.error || e?.message || 'Could not create the account.';
      return Response.json({ error: msg }, { status: 400 });
    }

    const refreshed = toItems(await svc.entities.User.list());
    const newUser = refreshed.find((u) => norm(u.email) === newEmail);
    if (!newUser) return Response.json({ error: 'The new account could not be created.' }, { status: 500 });

    await svc.entities.User.update(newUser.id, {
      full_name: fullName,
      role: oldUser.role === 'admin' ? 'admin' : 'user',
      must_change_password: true,
      created_by_admin: true,
    });

    const approvalData = {
      email: newEmail,
      full_name: fullName,
      auth_method: 'admin_created',
      status: 'approved',
      temporary_password: tempPassword,
      credentials_sent: false,
    };
    const existingApprovals = toItems(
      await svc.entities.AccountApproval.filter({ email: newEmail }, { sort: '-created_date', limit: 1 })
    );
    if (existingApprovals[0]) {
      await svc.entities.AccountApproval.update(existingApprovals[0].id, approvalData);
    } else {
      await svc.entities.AccountApproval.create(approvalData);
    }

    // Move the member's data to the new account.
    await Promise.all([
      svc.entities.ProgramResult.updateMany(
        { user_id: oldUser.id },
        { $set: { user_id: newUser.id, user_name: fullName } }
      ),
      svc.entities.MemberMax.updateMany(
        { user_id: oldUser.id },
        { $set: { user_id: newUser.id, user_name: fullName } }
      ),
      svc.entities.AccessRequest.updateMany(
        { user_id: oldUser.id },
        { $set: { user_id: newUser.id, user_email: newEmail, user_name: fullName } }
      ),
      oldEmail
        ? svc.entities.AccessRequest.updateMany(
            { user_email: oldEmail },
            { $set: { user_id: newUser.id, user_email: newEmail, user_name: fullName } }
          )
        : Promise.resolve(),
      oldEmail
        ? svc.entities.InviteLink.updateMany({ email: oldEmail }, { $set: { email: newEmail } })
        : Promise.resolve(),
      svc.entities.InviteLink.updateMany({ used_by: oldUser.id }, { $set: { used_by: newUser.id } }),
      oldEmail ? svc.entities.AccountApproval.deleteMany({ email: oldEmail }) : Promise.resolve(),
    ]);

    await svc.entities.User.delete(oldUser.id).catch((e) =>
      e.status === 404 ? null : Promise.reject(e)
    );

    await svc.entities.EmailChangeRequest.update(requestId, { status: 'approved', processed_date: now });

    let credentialsSent = false;
    try {
      await base44.functions.invoke('sendMemberCredentials', { email: newEmail });
      credentialsSent = true;
    } catch {
      credentialsSent = false;
    }

    return Response.json({ ok: true, email: newEmail, credentials_sent: credentialsSent });
  } catch (error) {
    return Response.json({ error: error.message || 'Could not process the request.' }, { status: 500 });
  }
}