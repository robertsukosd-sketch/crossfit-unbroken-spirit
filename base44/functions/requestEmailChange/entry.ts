import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const toItems = (res) => (Array.isArray(res) ? res : res?.items || []);
const norm = (v) => (v || '').trim().toLowerCase();

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const caller = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!caller) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const newEmail = norm(body.new_email);
    const currentEmail = norm(caller.email);

    if (!newEmail || newEmail.length > 254 || !EMAIL_RE.test(newEmail)) {
      return Response.json({ error: 'The email address is not valid.' }, { status: 400 });
    }
    if (newEmail === currentEmail) {
      return Response.json({ error: 'This is already your email address.' }, { status: 400 });
    }

    const svc = base44.asServiceRole;
    const users = toItems(await svc.entities.User.list());
    if (users.some((u) => norm(u.email) === newEmail)) {
      return Response.json({ error: 'An account with this email address already exists.' }, { status: 409 });
    }

    const data = {
      user_id: caller.id,
      user_name: caller.full_name || currentEmail,
      old_email: currentEmail,
      new_email: newEmail,
      status: 'pending',
    };

    const pending = toItems(
      await svc.entities.EmailChangeRequest.filter(
        { user_id: caller.id, status: 'pending' },
        { sort: '-created_date', limit: 1 }
      )
    );
    if (pending[0]) {
      await svc.entities.EmailChangeRequest.update(pending[0].id, data);
    } else {
      await svc.entities.EmailChangeRequest.create(data);
    }

    return Response.json({ ok: true, new_email: newEmail });
  } catch (error) {
    return Response.json({ error: error.message || 'Could not send the request.' }, { status: 500 });
  }
}