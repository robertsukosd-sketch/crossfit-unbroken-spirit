import React from 'react';

const TONES = {
  default: 'border-zinc-700 text-gray-300 hover:border-blue-500 hover:text-sky-300',
  primary: 'border-blue-600 bg-blue-600 text-white hover:bg-blue-500',
  success: 'border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/10',
  danger: 'border-red-500/40 text-red-300 hover:bg-red-500/10',
};

/**
 * Icon action button: on desktop the label appears on hover; on touch devices
 * (where hover does not exist) the label is shown inside the button.
 */
export default function TableActionButton({
  label,
  onClick,
  disabled = false,
  tone = 'default',
  labelOnTouch = true,
  children,
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className={`group relative inline-flex items-center gap-1 rounded-full border p-2 text-xs font-bold transition disabled:opacity-50 ${
        TONES[tone] || TONES.default
      }`}
    >
      {children}
      {labelOnTouch && (
        <span className="hidden whitespace-nowrap [@media(hover:none)]:inline">{label}</span>
      )}
      <span className="pointer-events-none absolute right-full top-1/2 z-20 mr-2 hidden -translate-y-1/2 whitespace-nowrap rounded-full bg-blue-600 px-2 py-1 text-[11px] font-bold text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100 [@media(hover:hover)]:block">
        {label}
      </span>
    </button>
  );
}