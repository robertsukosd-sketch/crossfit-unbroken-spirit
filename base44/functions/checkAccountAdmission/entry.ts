import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

const PENDING_REASON = "Your account is waiting for an administrator's approval.";
const REJECTED_REASON = 'Your account request was rejected. Contact the gym for details.';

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
    const body = await req.json().catch(() => ({}));

    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return Response.json({ allow: false, reason: 'The email address is not valid.' });
    }
    const fullName = typeof body.full_name === 'string' ? body.full_name.trim().slice(0, 200) : '';
    const authMethod = typeof body.auth_method === 'string' ? body.auth_method.slice(0, 40) : '';
    const appUserId = typeof body.app_user_id === 'string' ? body.app_user_id.trim() : '';

    const record =
      toItems(
        await svc.entities.AccountApproval.filter({ email }, { sort: '-created_date', limit: 1 })
      )[0] || null;

    // A personal invite link for this email grants access automatically.
    const invite =
      toItems(await svc.entities.InviteLink.filter({ email, status: 'active' }, { limit: 1 }))[0] ||
      null;

    if (invite) {
      let userId = appUserId;
      if (!userId) {
        const users = toItems(await svc.entities.User.list());
        userId =
          users.find((u) => (u.email || '').trim().toLowerCase() === email)?.id || '';
      }
      const today = todayISO();
      const reqData = {
        user_id: userId,
        user_email: email,
        user_name: fullName || email,
        status: 'approved',
        program_id: invite.program_id || '',
        invite_id: invite.id,
        invite_label: invite.label || email,
        approved_date: today,
        next_payment_date: addMonth(today),
      };
      const existingReq =
        toItems(
          await svc.entities.AccessRequest.filter(
            { user_email: email },
            { sort: '-created_date', limit: 1 }
          )
        )[0] || null;
      if (existingReq) {
        await svc.entities.AccessRequest.update(existingReq.id, reqData);
      } else {
        await svc.entities.AccessRequest.create(reqData);
      }

      if (record) {
        await svc.entities.AccountApproval.update(record.id, { status: 'approved' });
      } else {
        await svc.entities.AccountApproval.create({
          email,
          full_name: fullName || email,
          auth_method: authMethod || 'invite',
          status: 'approved',
        });
      }

      await svc.entities.InviteLink.update(invite.id, {
        status: 'used',
        used_by: userId,
        used_date: new Date().toISOString(),
      });

      return Response.json({ allow: true });
    }

    if (record) {
      if (record.status === 'approved') return Response.json({ allow: true });
      if (record.status === 'rejected') return Response.json({ allow: false, reason: REJECTED_REASON });
      return Response.json({ allow: false, reason: PENDING_REASON });
    }

    const users = toItems(await svc.entities.User.list());
    const existingUser = users.find((u) => (u.email || '').trim().toLowerCase() === email);
    if (existingUser?.role === 'admin') return Response.json({ allow: true });

    await svc.entities.AccountApproval.create({
      email,
      full_name: fullName,
      auth_method: authMethod,
      status: 'pending',
    });

    return Response.json({ allow: false, reason: PENDING_REASON });
  } catch (error) {
    return Response.json({ allow: false, reason: error.message }, { status: 500 });
  }
}