/**
 * Cronômetro de leitura. Guarda o horário em que foi iniciado (e o tempo já
 * acumulado em pausas), não uma contagem: assim continua certo com a tela
 * bloqueada, com o app em segundo plano ou fechado. Fica salvo no
 * armazenamento chave-valor e é um só para o app todo.
 */
import Storage from 'expo-sqlite/kv-store';
import { useEffect, useState, useSyncExternalStore } from 'react';

const KEY = 'lido.readingTimer';

export type TimerState = {
  /** Quando a contagem atual começou (ms desde 1970); `null` se pausado */
  runningSince: number | null;
  /** Tempo contado antes da última pausa, em ms */
  accumulatedMs: number;
};

const IDLE: TimerState = { runningSince: null, accumulatedMs: 0 };

const listeners = new Set<() => void>();
let state: TimerState | null = null;

function read(): TimerState {
  if (state) return state;
  try {
    const saved = Storage.getItemSync(KEY);
    state = saved ? (JSON.parse(saved) as TimerState) : IDLE;
  } catch {
    state = IDLE;
  }
  return state;
}

function write(next: TimerState) {
  state = next;
  if (next.runningSince === null && next.accumulatedMs === 0) Storage.removeItemSync(KEY);
  else Storage.setItemSync(KEY, JSON.stringify(next));
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Tempo total contado, em ms. */
export function elapsedMs(timer: TimerState, now = Date.now()): number {
  return timer.accumulatedMs + (timer.runningSince === null ? 0 : now - timer.runningSince);
}

/** Minutos para a sessão: arredondados, e pelo menos 1 se o cronômetro contou algo. */
export function timerMinutes(ms: number): number {
  return ms <= 0 ? 0 : Math.max(1, Math.round(ms / 60_000));
}

/** "4:05" ou, a partir de uma hora, "1:04:05". */
export function formatTimer(ms: number): string {
  const total = Math.floor(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
}

export function startTimer() {
  const timer = read();
  if (timer.runningSince === null) write({ ...timer, runningSince: Date.now() });
}

export function pauseTimer() {
  const timer = read();
  if (timer.runningSince !== null) {
    write({ runningSince: null, accumulatedMs: elapsedMs(timer) });
  }
}

export function resetTimer() {
  write(IDLE);
}

/**
 * Estado do cronômetro e o tempo contado, atualizado a cada segundo enquanto
 * ele roda.
 */
export function useReadingTimer() {
  const timer = useSyncExternalStore(subscribe, read);
  const [now, setNow] = useState(() => Date.now());
  const running = timer.runningSince !== null;

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [running]);

  // Logo depois de iniciar, `now` ainda é de antes do início (só muda no
  // próximo segundo); nesse instante conta como zero, nunca negativo.
  const ms = running
    ? elapsedMs(timer, Math.max(now, timer.runningSince ?? now))
    : timer.accumulatedMs;
  return { running, started: running || timer.accumulatedMs > 0, elapsedMs: ms };
}
