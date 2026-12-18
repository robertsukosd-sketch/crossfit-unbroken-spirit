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
    if (!access) return Response.json({ status: 'none' });
    if (access.status !== 'approved') return Response.json({ status: access.status });

    if (!access.program_id) {
      return Response.json({ status: 'approved', program: null, days: [] });
    }

    const program = await base44.asServiceRole.entities.TrainingProgram.get(access.program_id).catch(
      (e) => (e.status === 404 ? null : Promise.reject(e))
    );
    const daysPage = await base44.asServiceRole.entities.ProgramDay.filter(
      { program_id: access.program_id },
      { sort: 'date', limit: 400 }
    );

    return Response.json({
      status: 'approved',
      program,
      days: daysPage.items || [],
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}