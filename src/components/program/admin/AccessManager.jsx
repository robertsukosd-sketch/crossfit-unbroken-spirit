import React, { useState } from 'react';
import AccessRequestRow from './AccessRequestRow';
import AccountApprovals from './AccountApprovals';
import CreateMemberAccount from './CreateMemberAccount';

export default function AccessManager({ requests, programs, onChanged }) {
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

      <AccountApprovals key={version} />

      {programs.length === 0 && (
        <p className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200">
          Nu există niciun program. Creează un program în tabul „Programe” înainte de a aproba cereri.
        </p>
      )}

      <section>
        <h3 className="mb-3 text-lg font-black">Cereri în așteptare ({pending.length})</h3>
        <div className="space-y-3">
          {pending.length === 0 && <p className="text-sm text-gray-400">Nicio cerere în așteptare.</p>}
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

      <section>
        <h3 className="mb-3 text-lg font-black">Membri aprobați ({approved.length})</h3>
        <div className="space-y-3">
          {approved.length === 0 && <p className="text-sm text-gray-400">Niciun membru aprobat încă.</p>}
          {approved.map((request) => (
            <AccessRequestRow
              key={request.id}
              request={request}
              programs={programs}
              onChanged={onChanged}
            />
          ))}
        </div>
      </section>

      {rejected.length > 0 && (
        <section>
          <h3 className="mb-3 text-lg font-black">Respinși ({rejected.length})</h3>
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