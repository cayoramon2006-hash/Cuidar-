import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';

import { getJSON, KEYS, setJSON } from '@/lib/storage';
import { darkPalette, lightPalette, type Palette, type ThemeMode } from './palette';

type Prefs = { mode: ThemeMode; largeText: boolean };

type ThemeValue = {
  colors: Palette;
  isDark: boolean;
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
  largeText: boolean;
  setLargeText: (value: boolean) => void;
  scale: number;
};

const ThemeContext = createContext<ThemeValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const [prefs, setPrefs] = useState<Prefs>({ mode: 'auto', largeText: false });

  useEffect(() => {
    getJSON<Prefs>(KEYS.prefs, { mode: 'auto', largeText: false }).then(setPrefs);
  }, []);

  const update = useCallback((changes: Partial<Prefs>) => {
    setPrefs((current) => {
      const next = { ...current, ...changes };
      setJSON(KEYS.prefs, next).catch(() => {});
      return next;
    });
  }, []);

  const value = useMemo<ThemeValue>(() => {
    const isDark = prefs.mode === 'dark' || (prefs.mode === 'auto' && system === 'dark');
    return {
      colors: isDark ? darkPalette : lightPalette,
      isDark,
      mode: prefs.mode,
      setMode: (mode) => update({ mode }),
      largeText: prefs.largeText,
      setLargeText: (largeText) => update({ largeText }),
      scale: prefs.largeText ? 1.15 : 1,
    };
  }, [prefs, system, update]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeValue {
  const value = useContext(ThemeContext);
  if (!value) throw new Error('useTheme precisa estar dentro de ThemeProvider.');
  return value;
}
