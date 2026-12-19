import { useCallback, useEffect, useState } from 'react';

const STORAGE_KEY = 'cfus-theme-mode';
const EVENT = 'cfus-theme-change';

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

export function setThemeMode(mode) {
  try {
    localStorage.setItem(STORAGE_KEY, mode === 'light' ? 'light' : 'dark');
  } catch {
    // ignore storage errors
  }
  window.dispatchEvent(new Event(EVENT));
}

export function useThemeMode() {
  const [mode, setModeState] = useState(getThemeMode);

  useEffect(() => {
    const sync = () => setModeState(getThemeMode());
    window.addEventListener(EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const setMode = useCallback((next) => setThemeMode(next), []);
  return { mode, setMode };
}