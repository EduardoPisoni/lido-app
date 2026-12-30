import Storage from 'expo-sqlite/kv-store';
import { Platform } from 'react-native';

import { changeColorScheme } from '@/theme/color-scheme';

import { useStoredChoice } from './stored-choice';

const KEY = 'lido.theme';
/** `auto` segue o modo claro/escuro do celular. */
const THEME_CHOICES = ['auto', 'light', 'dark'] as const;
export type ThemeChoice = (typeof THEME_CHOICES)[number];

export const THEME_OPTIONS: { value: ThemeChoice; label: string }[] = [
  { value: 'auto', label: 'Sistema' },
  { value: 'light', label: 'Claro' },
  { value: 'dark', label: 'Escuro' },
];

function applyTheme(choice: ThemeChoice) {
  // O react-native-web não tem `setColorScheme`: lá o app segue sempre o navegador.
  if (Platform.OS !== 'web') changeColorScheme(choice);
}

/** Reaplica o tema salvo. Chamar antes da primeira tela, para ela não piscar no outro tema. */
export function restoreTheme() {
  const saved = Storage.getItemSync(KEY);
  if (saved === 'light' || saved === 'dark') applyTheme(saved);
}

export function useThemeChoice(): [ThemeChoice, (choice: ThemeChoice) => void] {
  const [choice, setChoice] = useStoredChoice<ThemeChoice>(KEY, THEME_CHOICES, 'auto');
  const update = (next: ThemeChoice) => {
    setChoice(next);
    applyTheme(next);
  };
  return [choice, update];
}
