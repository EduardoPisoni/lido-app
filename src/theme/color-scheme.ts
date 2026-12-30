import { useSyncExternalStore } from 'react';
import { Appearance, type ColorSchemeName } from 'react-native';

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Cobre as mudanças que vêm do celular, inclusive ao voltar para "Sistema".
  const subscription = Appearance.addChangeListener(listener);
  return () => {
    listeners.delete(listener);
    subscription.remove();
  };
}

/**
 * Troca o tema e avisa o app inteiro na hora. O React Native já muda o valor de
 * `getColorScheme` aqui, mas só avisa as telas depois da resposta do sistema: com o
 * `useColorScheme` dele, o que se redesenhasse antes disso mudava de cor sozinho.
 */
export function changeColorScheme(scheme: 'auto' | 'light' | 'dark') {
  Appearance.setColorScheme(scheme);
  listeners.forEach((listener) => listener());
}

/** O tema em uso. Usar no lugar do `useColorScheme` do React Native. */
export function useAppColorScheme(): ColorSchemeName | null | undefined {
  return useSyncExternalStore(subscribe, Appearance.getColorScheme);
}
