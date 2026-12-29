/**
 * Tela de boas-vindas: aparece só na primeira abertura de quem ainda não tem
 * dados. Guarda no armazenamento chave-valor se ela já foi concluída.
 */
import { router, type Href } from 'expo-router';
import Storage from 'expo-sqlite/kv-store';
import { useEffect, useSyncExternalStore } from 'react';

const DONE_KEY = 'lido.welcomeDone';

const listeners = new Set<() => void>();
/** Tela a abrir assim que as abas aparecerem, escolhida nas boas-vindas. */
let pendingRoute: Href | null = null;

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Cópia em memória, para não ler o armazenamento a cada renderização. */
let done: boolean | null = null;

function isWelcomeDone() {
  done ??= Storage.getItemSync(DONE_KEY) !== null;
  return done;
}

function setDone(value: boolean) {
  if (value) Storage.setItemSync(DONE_KEY, '1');
  else Storage.removeItemSync(DONE_KEY);
  done = value;
  listeners.forEach((listener) => listener());
}

/** Se as boas-vindas já foram concluídas. A tela se atualiza quando isso muda. */
export function useWelcomeDone(): boolean {
  return useSyncExternalStore(subscribe, isWelcomeDone);
}

/** Marca as boas-vindas como vistas, sem mostrar a tela (quem já tem dados não precisa dela). */
export function skipWelcome() {
  if (!isWelcomeDone()) setDone(true);
}

/** Conclui as boas-vindas e, se `next` for dado, abre essa tela por cima das abas. */
export function finishWelcome(next?: Href) {
  pendingRoute = next ?? null;
  setDone(true);
}

/** Mostra as boas-vindas de novo (só para testar em desenvolvimento). */
export function resetWelcome() {
  setDone(false);
}

/**
 * Devolve a tela escolhida e a esquece, para abrir uma vez só. Fica fora do hook
 * porque, dentro dele, o React Compiler descarta a cópia e o app tentaria abrir
 * `null`, o que o fecha.
 */
function takePendingRoute(): Href | null {
  const next = pendingRoute;
  pendingRoute = null;
  return next;
}

/** Abre a tela escolhida nas boas-vindas. Fica nas abas, que só existem depois delas. */
export function useWelcomeNextRoute() {
  useEffect(() => {
    const next = takePendingRoute();
    if (next) router.push(next);
  }, []);
}
