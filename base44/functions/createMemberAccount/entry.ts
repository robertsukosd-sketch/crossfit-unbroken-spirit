import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const toItems = (res) => (Array.isArray(res) ? res : res?.items || []);

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const caller = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!caller) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (caller.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const body = await req.json().catch(() => ({}));
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const fullName = typeof body.full_name === 'string' ? body.full_name.trim().slice(0, 200) : '';
    const programId = typeof body.program_id === 'string' ? body.program_id.trim() : '';

    if (!email || email.length > 254 || !EMAIL_RE.test(email)) {
      return Response.json({ error: 'The email address is not valid.' }, { status: 400 });
    }
    if (password.length < 8) {
      return Response.json({ error: 'The password must be at least 8 characters.' }, { status: 400 });
    }

    const findUserByEmail = async () => {
      const users = toItems(await base44.asServiceRole.entities.User.list());
      return users.find((u) => (u.email || '').trim().toLowerCase() === email) || null;
    };

    const existingUser = await findUserByEmail();
    if (existingUser) {
      return Response.json({ error: 'An account with this email address already exists.' }, { status: 409 });
    }

    try {
      await base44.auth.register({ email, password });
    } catch (e) {
      const msg =
        e?.response?.data?.message ||
        e?.response?.data?.error ||
        e?.message ||
        'Could not create the account.';
      return Response.json({ error: msg }, { status: 400 });
    }

    const newUser = await findUserByEmail();
    if (!newUser) {
      return Response.json({ error: 'The account could not be created.' }, { status: 500 });
    }

    await base44.asServiceRole.entities.User.update(newUser.id, {
      full_name: fullName || email,
      role: 'user',
      must_change_password: true,
      created_by_admin: true,
    });

    const approvalData = {
      email,
      full_name: fullName || email,
      auth_method: 'admin_created',
      status: 'approved',
      temporary_password: password,
      credentials_sent: false,
    };
    const existingApprovals = toItems(
      await base44.asServiceRole.entities.AccountApproval.filter(
        { email },
        { sort: '-created_date', limit: 1 }
      )
    );
    if (existingApprovals[0]) {
      await base44.asServiceRole.entities.AccountApproval.update(
        existingApprovals[0].id,
        approvalData
      );
    } else {
      await base44.asServiceRole.entities.AccountApproval.create(approvalData);
    }

    const today = new Date().toISOString().slice(0, 10);
    const [ty, tm, td] = today.split('-').map(Number);
    const lastDayNext = new Date(Date.UTC(ty, tm + 1, 0)).getUTCDate();
    const nextPayment = new Date(Date.UTC(ty, tm, Math.min(td, lastDayNext)))
      .toISOString()
      .slice(0, 10);
    const requestData = {
      user_id: newUser.id,
      user_email: email,
      user_name: fullName || email,
      status: 'approved',
      invite_label: 'Account created by an administrator',
      approved_date: today,
      next_payment_date: nextPayment,
      ...(programId ? { program_id: programId } : {}),
    };
    const existingRequests = toItems(
      await base44.asServiceRole.entities.AccessRequest.filter(
        { user_email: email },
        { sort: '-created_date', limit: 1 }
      )
    );
    if (existingRequests[0]) {
      await base44.asServiceRole.entities.AccessRequest.update(
        existingRequests[0].id,
        requestData
      );
    } else {
      await base44.asServiceRole.entities.AccessRequest.create(requestData);
    }

    return Response.json({ ok: true, user_id: newUser.id, email });
  } catch (error) {
    return Response.json({ error: error.message || 'Could not create the account.' }, { status: 500 });
  }
}