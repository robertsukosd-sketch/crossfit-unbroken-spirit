import React, { useEffect } from 'react';
import { preloadThemeBackgrounds, useThemeMode } from '@/lib/theme';

/** Wraps member/admin pages with the fixed background image and text theme. */
export default function ThemeShell({ children }) {
  const { mode } = useThemeMode();

  useEffect(() => {
    preloadThemeBackgrounds(mode);
    const timer = setTimeout(() => {
      preloadThemeBackgrounds(mode === 'light' ? 'dark' : 'light');
    }, 1500);
    return () => clearTimeout(timer);
  }, [mode]);

  return (
    <div className={`relative min-h-screen ${mode === 'light' ? 'theme-light' : 'theme-dark'}`}>
      <div aria-hidden="true" className={`theme-bg theme-bg--${mode}`} />
      <div className="relative z-10 min-h-screen">{children}</div>
    </div>
  );
}