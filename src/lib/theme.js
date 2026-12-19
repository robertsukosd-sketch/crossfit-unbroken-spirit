import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

const STORAGE_KEY = 'cfus-theme-mode';
const MEMBER_PATHS = ['/competitor-programming', '/profil', '/program'];

export const THEME_BACKGROUNDS = {
  dark: [
    'https://base44.app/api/apps/69948c0d6b8aa61f49f0a23d/files/mp/public/69948c0d6b8aa61f49f0a23d/9d6b4c986fa1070ccc10fa5f19602464_mobileNavy.jpg',
    'https://base44.app/api/apps/69948c0d6b8aa61f49f0a23d/files/mp/public/69948c0d6b8aa61f49f0a23d/0c8fd7223732d9354d2184ef31d7f185_tabletNavy.jpg',
    'https://base44.app/api/apps/69948c0d6b8aa61f49f0a23d/files/mp/public/69948c0d6b8aa61f49f0a23d/11593d33ae28fbc79acb6447081c7bdf_desktopNavy.jpg',
  ],
  light: [
    'https://base44.app/api/apps/69948c0d6b8aa61f49f0a23d/files/mp/public/69948c0d6b8aa61f49f0a23d/04e6d2f41513de2945e7104a12448c9e_mobileCream.jpg',
    'https://base44.app/api/apps/69948c0d6b8aa61f49f0a23d/files/mp/public/69948c0d6b8aa61f49f0a23d/91f79d66cf787aa4601738ad3dafa14d_tabletCream.jpg',
    'https://base44.app/api/apps/69948c0d6b8aa61f49f0a23d/files/mp/public/69948c0d6b8aa61f49f0a23d/57f58ac58a785341f304d7bfb5d16143_desktopCream.jpg',
  ],
};

const preloaded = new Set();

/** Warms the browser cache for every device size of a theme so resizing is instant. */
export function preloadThemeBackgrounds(mode) {
  if (typeof window === 'undefined') return;
  (THEME_BACKGROUNDS[mode] || []).forEach((url) => {
    if (preloaded.has(url)) return;
    preloaded.add(url);
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
  });
}

export function getThemeMode() {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

function applyPageBackground(mode) {
  try {
    const path = window.location.pathname || '';
    const isMember = MEMBER_PATHS.some((p) => path.indexOf(p) === 0);
    const bg = isMember ? (mode === 'light' ? '#f5efe0' : '#0b1026') : '#000000';
    const styleEl = document.getElementById('theme-boot-bg');
    if (styleEl) {
      styleEl.textContent = `html, body { background-color: ${bg} !important; }`;
    } else {
      document.documentElement.style.backgroundColor = bg;
    }
    document.documentElement.style.colorScheme = mode === 'light' ? 'light' : 'dark';
  } catch {
    // ignore
  }
}

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const [mode, setModeState] = useState(getThemeMode);

  const setMode = useCallback((next) => {
    const value = next === 'light' ? 'light' : 'dark';
    setModeState(value);
    try {
      localStorage.setItem(STORAGE_KEY, value);
    } catch {
      // ignore storage errors
    }
    applyPageBackground(value);
  }, []);

  useEffect(() => {
    const sync = () => setModeState(getThemeMode());
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  return React.createElement(ThemeContext.Provider, { value: { mode, setMode } }, children);
}

export function useThemeMode() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    return { mode: getThemeMode(), setMode: () => {} };
  }
  return ctx;
}