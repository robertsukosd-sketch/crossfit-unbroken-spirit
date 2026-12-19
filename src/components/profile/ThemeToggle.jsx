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
    <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
      <div className="flex items-start gap-3">
        <Sun className="mt-0.5 h-6 w-6 flex-shrink-0 text-sky-400" />
        <div>
          <h2 className="text-xl font-black">Fundal</h2>
          <p className="mt-1 text-sm text-gray-400">
            Alege culoarea de fundal a aplicației.
          </p>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2">
        {OPTIONS.map(({ id, label, icon: Icon }) => {
          const active = mode === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setMode(id)}
              aria-pressed={active}
              className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-3 text-sm font-bold transition ${
                active
                  ? 'border-sky-400 bg-sky-500/15 text-sky-300'
                  : 'border-zinc-700 text-gray-300 hover:border-sky-400'
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          );
        })}
      </div>
    </section>
  );
}