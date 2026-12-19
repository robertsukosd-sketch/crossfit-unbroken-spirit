import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

const toItems = (res) => (Array.isArray(res) ? res : res?.items || []);
const FALLBACK_APP_URL = 'https://crossfit-forge-strong.base44.app';
const newInviteToken = () =>
  (crypto.randomUUID().replace(/-/g, '') + crypto.randomUUID().replace(/-/g, '')).slice(0, 40);

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const caller = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!caller) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (caller.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const body = await req.json().catch(() => ({}));
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    if (!email) return Response.json({ error: 'Email is required.' }, { status: 400 });

    const approvals = toItems(
      await base44.asServiceRole.entities.AccountApproval.filter(
        { email },
        { sort: '-created_date', limit: 1 }
      )
    );
    const approval = approvals[0];
    if (!approval || !approval.temporary_password) {
      return Response.json(
        {
          error:
            'The temporary password is no longer available (it was already changed or the account was not created by an administrator).',
        },
        { status: 400 }
      );
    }

    // Prefer the site the admin is using (e.g. the custom domain) so the emailed
    // link matches it; fall back to the platform app URL.
    const ALLOWED_HOSTS = ['unbrokenspirit.ro', 'base44.app', 'base44.com'];
    let requestOrigin = '';
    const rawOrigin = req.headers.get('Origin') || req.headers.get('Referer') || '';
    try {
      const parsed = new URL(rawOrigin);
      const host = parsed.hostname.toLowerCase();
      const trusted = ALLOWED_HOSTS.some(
        (allowed) => host === allowed || host.endsWith(`.${allowed}`)
      );
      if (parsed.protocol === 'https:' && trusted) requestOrigin = parsed.origin;
    } catch {
      requestOrigin = '';
    }

    const origin = (requestOrigin || req.headers.get('X-Base44-App-Url') || FALLBACK_APP_URL).replace(
      /\/$/,
      ''
    );
    const svc = base44.asServiceRole;
    const memberRequests = toItems(
      await svc.entities.AccessRequest.filter(
        { user_email: email },
        { sort: '-created_date', limit: 1 }
      )
    );
    const programId = memberRequests[0]?.program_id || '';
    let invite = toItems(
      await svc.entities.InviteLink.filter({ email, status: 'active' }, { limit: 1 })
    )[0];
    if (invite && (invite.program_id || '') !== programId) {
      invite = await svc.entities.InviteLink.update(invite.id, { program_id: programId });
    }
    if (!invite) {
      invite = await svc.entities.InviteLink.create({
        token: newInviteToken(),
        email,
        program_id: programId,
        label: approval.full_name || email,
        status: 'active',
      });
    }
    const programUrl = `${origin}/competitor-programming?invite=${invite.token}`;

    const sendResult = await base44.asServiceRole.integrations.Core.SendEmail({
      to: email,
      template_name: 'MemberCredentials',
      category: 'transactional',
      variables: {
        full_name: approval.full_name || email,
        email,
        password: approval.temporary_password,
        program_url: programUrl,
        app_url: origin,
      },
    });

    if (sendResult && sendResult.success === false) {
      return Response.json(
        { error: sendResult.message || 'The email could not be sent.' },
        { status: 400 }
      );
    }

    await base44.asServiceRole.entities.AccountApproval.update(approval.id, {
      credentials_sent: true,
      credentials_sent_date: new Date().toISOString(),
    });

    return Response.json({ ok: true, sent_to: email });
  } catch (error) {
    return Response.json(
      { error: error.message || 'Could not send the access details.' },
      { status: 500 }
    );
  }
}