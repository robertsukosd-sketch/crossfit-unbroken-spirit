import React, { useState } from 'react';
import { Clock, Users, UserX } from 'lucide-react';
import AccessRequestRow from './AccessRequestRow';
import AccountApprovals from './AccountApprovals';
import CreateMemberAccount from './CreateMemberAccount';
import MembersTable from './MembersTable';
import EmailChangeRequests from './EmailChangeRequests';
import InvitesManager from './InvitesManager';

export default function AccessManager({ requests, programs, onChanged, onInvitesChanged }) {
  const [version, setVersion] = useState(0);
  const pending = requests.filter((r) => r.status === 'pending');
  const approved = requests.filter((r) => r.status === 'approved');
  const rejected = requests.filter((r) => r.status === 'rejected');

  return (
    <div className="space-y-8">
      <CreateMemberAccount
        programs={programs}
        onCreated={async () => {
          setVersion((v) => v + 1);
          if (onChanged) await onChanged();
        }}
      />

      <InvitesManager programs={programs} onChanged={onInvitesChanged} />

      <AccountApprovals key={version} onChanged={onChanged} />

      <EmailChangeRequests key={`email-${version}`} onChanged={onChanged} />

      {programs.length === 0 && (
        <p className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200">
          No program exists. Create a program in the "Programs" tab before approving requests.
        </p>
      )}

      <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
        <h3 className="mb-3 flex items-center gap-2 text-lg font-black">
          <Clock className="h-5 w-5 flex-shrink-0 text-sky-400" />
          Pending requests ({pending.length})
        </h3>
        <div className="space-y-3">
          {pending.map((request) => (
            <AccessRequestRow
              key={request.id}
              request={request}
              programs={programs}
              onChanged={onChanged}
            />
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
        <h3 className="mb-3 flex items-center gap-2 text-lg font-black">
          <Users className="h-5 w-5 flex-shrink-0 text-sky-400" />
          Approved members ({approved.length})
        </h3>
        <MembersTable requests={approved} programs={programs} onChanged={onChanged} />
      </section>

      {rejected.length > 0 && (
        <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
          <h3 className="mb-3 flex items-center gap-2 text-lg font-black">
            <UserX className="h-5 w-5 flex-shrink-0 text-sky-400" />
            Rejected ({rejected.length})
          </h3>
          <div className="space-y-3">
            {rejected.map((request) => (
              <AccessRequestRow
                key={request.id}
                request={request}
                programs={programs}
                onChanged={onChanged}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}