import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

const PENDING_REASON = 'Your account is waiting for an administrator\'s approval.';
const REJECTED_REASON = 'Your account request was rejected. Contact the gym for details.';

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const body = await req.json().catch(() => ({}));

    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return Response.json({ allow: false, reason: 'The email address is not valid.' });
    }
    const fullName = typeof body.full_name === 'string' ? body.full_name.trim().slice(0, 200) : '';
    const authMethod = typeof body.auth_method === 'string' ? body.auth_method.slice(0, 40) : '';

    const page = await base44.asServiceRole.entities.AccountApproval.filter(
      { email },
      { sort: '-created_date', limit: 1 }
    );
    const record = page.items?.[0] || null;

    if (record) {
      if (record.status === 'approved') return Response.json({ allow: true });
      if (record.status === 'rejected') return Response.json({ allow: false, reason: REJECTED_REASON });
      return Response.json({ allow: false, reason: PENDING_REASON });
    }

    const users = await base44.asServiceRole.entities.User.list();
    const userList = Array.isArray(users) ? users : users?.items || [];
    const existingUser = userList.find((u) => (u.email || '').trim().toLowerCase() === email);
    if (existingUser?.role === 'admin') return Response.json({ allow: true });

    await base44.asServiceRole.entities.AccountApproval.create({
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