import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const currentPassword = typeof body.currentPassword === 'string' ? body.currentPassword : '';
    const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';

    if (!currentPassword) {
      return Response.json({ error: 'Enter your current password.' }, { status: 400 });
    }
    if (newPassword.length < 8) {
      return Response.json(
        { error: 'The new password must be at least 8 characters.' },
        { status: 400 }
      );
    }
    if (newPassword === currentPassword) {
      return Response.json(
        { error: 'The new password must be different from the current one.' },
        { status: 400 }
      );
    }

    try {
      await base44.auth.changePassword({
        userId: user.id,
        currentPassword,
        newPassword,
      });
    } catch (e) {
      const msg =
        e?.response?.data?.message ||
        e?.response?.data?.error ||
        e?.message ||
        'The current password is not correct.';
      return Response.json({ error: msg }, { status: 400 });
    }

    await base44.asServiceRole.entities.User.update(user.id, {
      must_change_password: false,
    });

    const email = (user.email || '').trim().toLowerCase();
    if (email) {
      await base44.asServiceRole.entities.AccountApproval.updateMany(
        { email },
        { $set: { temporary_password: '' } }
      );
    }

    return Response.json({ ok: true });
  } catch (error) {
    return Response.json(
      { error: error.message || 'Could not change the password.' },
      { status: 500 }
    );
  }
}