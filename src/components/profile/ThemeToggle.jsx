import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { useThemeMode } from '@/lib/theme';

const OPTIONS = [
  { id: 'dark', label: 'Dark Mode', icon: Moon },
  { id: 'light', label: 'Light Mode', icon: Sun },
];

export default function ThemeToggle() {
  const { mode, setMode } = useThemeMode();
  return (
    <div className="inline-flex items-center gap-1 rounded-full border border-zinc-700 bg-zinc-900/60 p-1 sm:gap-0.5 sm:p-0.5">
      {OPTIONS.map(({ id, label, icon: Icon }) => {
        const active = mode === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => setMode(id)}
            aria-label={label}
            aria-pressed={active}
            title={label}
            className={`flex h-11 w-11 touch-manipulation items-center justify-center rounded-full transition sm:h-8 sm:w-8 ${
              active ? 'bg-sky-500/20 text-sky-300' : 'text-gray-400 hover:text-sky-300'
            }`}
          >
            <Icon className="h-5 w-5 sm:h-4 sm:w-4" />
          </button>
        );
      })}
    </div>
  );
}