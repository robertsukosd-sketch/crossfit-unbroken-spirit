import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const caller = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!caller) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (caller.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const body = await req.json().catch(() => ({}));
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    if (!email || email.length > 254 || !EMAIL_RE.test(email)) {
      return Response.json({ error: 'The email address is not valid.' }, { status: 400 });
    }

    try {
      await base44.auth.resetPasswordRequest(email);
    } catch (e) {
      const msg =
        e?.response?.data?.message ||
        e?.response?.data?.error ||
        e?.message ||
        'Could not send the reset email.';
      return Response.json({ error: msg }, { status: 400 });
    }

    return Response.json({ ok: true, sent_to: email });
  } catch (error) {
    return Response.json(
      { error: error.message || 'Could not send the reset email.' },
      { status: 500 }
    );
  }
}