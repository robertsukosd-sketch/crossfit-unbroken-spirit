import { useCallback, useEffect, useState } from 'react';

const STORAGE_KEY = 'cfus-theme-mode';
const EVENT = 'cfus-theme-change';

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