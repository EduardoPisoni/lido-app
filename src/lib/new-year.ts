/**
 * Card de feliz ano novo em Hoje: guarda no armazenamento chave-valor o último
 * ano em que ele foi dispensado. No ano seguinte, o card volta a aparecer.
 */
import Storage from 'expo-sqlite/kv-store';
import { useSyncExternalStore } from 'react';

const DISMISSED_KEY = 'lido.newYearDismissed';

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Cópia em memória, para não ler o armazenamento a cada renderização. */
let dismissedYear: string | null | undefined;

function getDismissedYear() {
  if (dismissedYear === undefined) dismissedYear = Storage.getItemSync(DISMISSED_KEY);
  return dismissedYear;
}

function setDismissedYear(value: string | null) {
  if (value === null) Storage.removeItemSync(DISMISSED_KEY);
  else Storage.setItemSync(DISMISSED_KEY, value);
  dismissedYear = value;
  listeners.forEach((listener) => listener());
}

/** Ano em que o card foi dispensado, ou `null`. A tela se atualiza quando isso muda. */
export function useDismissedNewYear(): number | null {
  const year = useSyncExternalStore(subscribe, getDismissedYear);
  return year === null ? null : Number(year);
}

export function dismissNewYear(year: number) {
  setDismissedYear(String(year));
}

/** Mostra o card de novo (só para testar em desenvolvimento). */
export function resetNewYear() {
  setDismissedYear(null);
}
