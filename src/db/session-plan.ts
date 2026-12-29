/**
 * Regras para encaixar uma sessão nova entre as que já existem de uma leitura.
 *
 * As páginas de cada sessão são `endPage - startPage`. Para nenhuma página
 * contar duas vezes, cada sessão começa onde a anterior parou, inclusive quando
 * a pessoa registra depois um dia que tinha esquecido.
 */
import { toLocalDateString } from './dates';
import type { Session } from './schema';

export type ExistingSession = Pick<
  Session,
  'id' | 'startedAt' | 'utcOffsetMin' | 'startPage' | 'endPage' | 'durationMin' | 'location'
> & {
  /** Nome do local criado pela pessoa, se foi num deles */
  customLocation: string | null;
};

/** Dia local (AAAA-MM-DD) em que a sessão aconteceu. */
export function sessionDay(session: Pick<Session, 'startedAt' | 'utcOffsetMin'>): string {
  const local = new Date(session.startedAt).getTime() + session.utcOffsetMin * 60_000;
  return new Date(local).toISOString().slice(0, 10);
}

/**
 * Vizinhas de uma sessão nova no dia `day`: ela entra depois de todas as que já
 * existem nesse dia. Sessões sem página (audiobook) são ignoradas.
 */
export function findNeighbors(existing: ExistingSession[], day: string) {
  const withPages = existing
    .filter((s) => s.endPage !== null)
    .sort((a, b) => a.startedAt.localeCompare(b.startedAt));
  return {
    previous: withPages.findLast((s) => sessionDay(s) <= day) ?? null,
    next: withPages.find((s) => sessionDay(s) > day) ?? null,
  };
}

/**
 * Horário de início da sessão. Hoje, é agora menos a duração, sem voltar para o
 * dia anterior. Em outros dias não sabemos a hora, então usamos meio-dia. Em
 * ambos os casos fica depois das outras sessões do mesmo dia.
 */
export function sessionStart(
  existing: ExistingSession[],
  day: string,
  durationMin: number | null,
  now = new Date(),
): Date {
  const [y, m, d] = day.split('-').map(Number);
  const isToday = toLocalDateString(now) === day;
  const base = isToday
    ? Math.max(now.getTime() - (durationMin ?? 0) * 60_000, new Date(y, m - 1, d).getTime())
    : new Date(y, m - 1, d, 12).getTime();
  const sameDay = existing
    .filter((s) => sessionDay(s) === day)
    .map((s) => new Date(s.startedAt).getTime() + 1);
  return new Date(Math.max(base, ...sameDay));
}
