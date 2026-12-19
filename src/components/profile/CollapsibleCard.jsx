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
        className="block w-full text-left"
      >
        <div className="flex items-center gap-3">
          {icon}
          <h2 className={`min-w-0 flex-1 ${titleClassName}`}>{title}</h2>
          <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full border border-zinc-700 text-gray-300">
            {open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </span>
        </div>
        {subtitle && <p className={subtitleClassName}>{subtitle}</p>}
      </button>
      {open && <div>{children}</div>}
    </section>
  );
}