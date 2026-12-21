import Storage from 'expo-sqlite/kv-store';
import { useState } from 'react';

/**
 * Uma escolha da tela (por exemplo, lista ou grade) que continua igual na
 * próxima vez que o app abrir. Valores desconhecidos voltam para `fallback`.
 */
export function useStoredChoice<T extends string>(
  key: string,
  allowed: readonly T[],
  fallback: T,
): [T, (value: T) => void] {
  const [value, setValue] = useState<T>(() => {
    const saved = Storage.getItemSync(key);
    return allowed.find((option) => option === saved) ?? fallback;
  });

  const update = (next: T) => {
    Storage.setItemSync(key, next);
    setValue(next);
  };

  return [value, update];
}
