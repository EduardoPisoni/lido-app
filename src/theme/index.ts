import { DarkTheme, DefaultTheme, type Theme } from 'expo-router';

import { useAppColorScheme } from './color-scheme';
import { Colors, type Palette } from './colors';

export * from './colors';
export * from './typography';

/**
 * Devolve as cores do tema atual. O app segue o modo claro/escuro do
 * celular, a não ser que a pessoa escolha um tema em Ajustes (`src/lib/theme-choice.ts`).
 */
export function useColors(): Palette {
  const scheme = useAppColorScheme();
  return scheme === 'dark' ? Colors.dark : Colors.light;
}

export function useIsDark(): boolean {
  return useAppColorScheme() === 'dark';
}

/** Tema da navegação (cabeçalhos, abas, fundo entre telas). */
export function useNavigationTheme(): Theme {
  const dark = useIsDark();
  const c = dark ? Colors.dark : Colors.light;
  const base = dark ? DarkTheme : DefaultTheme;
  return {
    ...base,
    colors: {
      ...base.colors,
      primary: c.primary,
      background: c.background,
      card: c.background,
      text: c.text,
      border: c.border,
      notification: c.accent,
    },
  };
}
