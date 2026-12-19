import React from 'react';
import { useThemeMode } from '@/lib/theme';

/** Wraps member/admin pages with the fixed background image and text theme. */
export default function ThemeShell({ children }) {
  const { mode } = useThemeMode();
  return (
    <div className={`relative min-h-screen ${mode === 'light' ? 'theme-light' : 'theme-dark'}`}>
      <div aria-hidden="true" className={`theme-bg theme-bg--${mode}`} />
      <div className="relative z-10 min-h-screen">{children}</div>
    </div>
  );
}