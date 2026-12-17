import * as SecureStore from 'expo-secure-store';
import { createContext, PropsWithChildren, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';

export type ThemePreference = 'Dark' | 'Light' | 'System';

const palettes = {
  light: { background: '#f6f6f2', 'background--lvl1': '#eeeeea', 'background--lvl2': '#e3e3dd', 'background-card': '#ffffff', 'background-card--lvl1': '#f8f8f5', 'background-card--lvl2': '#f1f1eb', navigation: '#f1f1eb', text: '#171700', muted: '#777765', border: '#e3e3dd', subtle: '#f4eedb', accent: '#927a3b' },
  dark: { background: '#343413', 'background--lvl1': '#2b2b17', 'background--lvl2': '#45452d', 'background-card': '#282820', 'background-card--lvl1': '#303026', 'background-card--lvl2': '#3a3a2d', navigation: '#2b2b17', text: '#f6f6f2', muted: '#b8b8a3', border: '#50503a', subtle: '#484125', accent: '#e2d2a0' },
} as const;

type Palette = { background: string; 'background--lvl1': string; 'background--lvl2': string; 'background-card': string; 'background-card--lvl1': string; 'background-card--lvl2': string; navigation: string; text: string; muted: string; border: string; subtle: string; accent: string };
type ThemeContextValue = { preference: ThemePreference; isDark: boolean; colors: Palette; setPreference: (value: ThemePreference) => void };
const ThemeContext = createContext<ThemeContextValue | null>(null);

export function AppThemeProvider({ children }: PropsWithChildren) {
  const systemScheme = useColorScheme();
  const [preference, setPreferenceState] = useState<ThemePreference>('System');

  useEffect(() => {
    void SecureStore.getItemAsync('settings.theme').then((saved) => {
      if (saved === 'Dark' || saved === 'Light' || saved === 'System') setPreferenceState(saved);
    }).catch((error) => {});
  }, []);

  const setPreference = useCallback((value: ThemePreference) => {
    setPreferenceState(value);
    void SecureStore.setItemAsync('settings.theme', value).catch((error) => {});
  }, []);

  const isDark = preference === 'Dark' || (preference === 'System' && systemScheme === 'dark');
  const value = useMemo(() => ({ preference, isDark, colors: isDark ? palettes.dark : palettes.light, setPreference }), [preference, isDark, setPreference]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useAppTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useAppTheme must be used inside AppThemeProvider');
  return context;
}
