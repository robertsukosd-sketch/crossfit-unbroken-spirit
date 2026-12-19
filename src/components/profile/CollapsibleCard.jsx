import React, { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

/** Card whose content stays collapsed until the header is tapped. */
export default function CollapsibleCard({
  icon,
  title,
  subtitle,
  titleClassName = 'text-xl font-black sm:text-2xl',
  subtitleClassName = 'mt-1 text-sm text-gray-400',
  className = '',
  children,
}) {
  const [open, setOpen] = useState(false);

  return (
    <section className={className}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="flex w-full items-start gap-3 text-left"
      >
        {icon}
        <div className="min-w-0 flex-1">
          <h2 className={titleClassName}>{title}</h2>
          {subtitle && <p className={subtitleClassName}>{subtitle}</p>}
        </div>
        <span className="mt-0.5 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full border border-zinc-700 text-gray-300">
          {open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </span>
      </button>
      {open && <div>{children}</div>}
    </section>
  );
}