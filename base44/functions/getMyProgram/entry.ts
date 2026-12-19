import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const requestsPage = await base44.asServiceRole.entities.AccessRequest.filter(
      { user_id: user.id },
      { sort: '-created_date', limit: 1 }
    );
    const access = requestsPage.items?.[0];

    // Admins can preview the active program without an access request.
    if (user.role === 'admin' && (!access || access.status !== 'approved')) {
      const activePage = await base44.asServiceRole.entities.TrainingProgram.filter(
        { is_active: true },
        { sort: '-created_date', limit: 1 }
      );
      const programsPage = activePage.items?.length
        ? activePage
        : await base44.asServiceRole.entities.TrainingProgram.list({
            sort: '-created_date',
            limit: 1,
          });
      const program = programsPage.items?.[0] || null;
      if (!program) return Response.json({ status: 'approved', program: null, days: [] });
      const previewDays = await base44.asServiceRole.entities.ProgramDay.filter(
        { program_id: program.id },
        { sort: 'date', limit: 400 }
      );
      return Response.json({ status: 'approved', program, days: previewDays.items || [] });
    }

    if (!access) return Response.json({ status: 'none' });
    if (access.status !== 'approved') return Response.json({ status: access.status });

    if (!access.program_id) {
      return Response.json({ status: 'approved', program: null, days: [] });
    }

    const program = await base44.asServiceRole.entities.TrainingProgram.get(access.program_id).catch(
      (e) => (e.status === 404 ? null : Promise.reject(e))
    );
    if (!program) {
      return Response.json({ status: 'approved', program: null, days: [] });
    }
    const daysPage = await base44.asServiceRole.entities.ProgramDay.filter(
      { program_id: access.program_id },
      { sort: 'date', limit: 400 }
    );

    const memberSince = String(access.approved_date || access.created_date || '').slice(0, 10);

    const addOneMonth = (iso: string) => {
      const parts = iso.split('-').map(Number);
      if (parts.length !== 3 || !parts[0] || !parts[1] || !parts[2]) return '';
      const [year, month, day] = parts;
      const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
      const clampedDay = Math.min(day, lastDay);
      return new Date(Date.UTC(year, month, clampedDay)).toISOString().slice(0, 10);
    };

    const explicitEnd = String(access.next_payment_date || '').slice(0, 10);
    const validUntil = explicitEnd || addOneMonth(memberSince);

    // Only days inside the member's membership window leave the server.
    const visibleDays = (daysPage.items || []).filter((day) => {
      const date = String(day.date || '').slice(0, 10);
      if (memberSince && date < memberSince) return false;
      if (validUntil && date > validUntil) return false;
      return true;
    });

    return Response.json({
      status: 'approved',
      program,
      days: visibleDays,
      member_since: memberSince || null,
      valid_until: validUntil || null,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}