import React from 'react';
import Logo from '@/components/landing/Logo';

/** Member area header: the app logo centered, with optional controls loaded below it. */
export default function MemberTopBar({ left, right }) {
  return (
    <div className="flex flex-col items-center gap-3">
      <Logo size={44} />
      {(left || right) && (
        <div className="flex w-full items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">{left}</div>
          <div className="flex flex-shrink-0 items-center gap-2">{right}</div>
        </div>
      )}
    </div>
  );
}