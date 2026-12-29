/**
 * Consultas de estatística. Tudo é calculado na hora a partir das tabelas
 * `sessions` e `readings`; não guardamos totais prontos.
 *
 * O dia de cada sessão é o dia LOCAL de quem leu: o horário em UTC é ajustado
 * pela coluna `utc_offset_min`. Assim uma leitura às 23h em Brasília continua
 * contando no mesmo dia.
 */
import { and, desc, eq, inArray, isNotNull, isNull, sql } from 'drizzle-orm';

import type { Database } from './client';
import { toLocalDateString } from './dates';
import { books, readings, sessions, type BookFormat, type CoverColor } from './schema';
import {
  RECENT_DAYS,
  daysBefore,
  recentPagesPerDay,
  type DailyReading,
  type EndedReading,
  type FinishedSpan,
  type GenreSession,
} from './stats-math';

/** Expressão SQL com a data/hora local da sessão. */
const localStart = sql`datetime(${sessions.startedAt}, ${sessions.utcOffsetMin} || ' minutes')`;
const pagesInSession = sql`coalesce(${sessions.endPage} - ${sessions.startPage}, 0)`;

/**
 * Último dia em que a leitura pode ter terminado. Numa data aproximada, `finishedOn`
 * é o primeiro dia do mês ou do ano.
 */
const lastFinishedDay = sql`case ${readings.finishedPrecision}
  when 'year' then date(${readings.finishedOn}, 'start of year', '+1 year', '-1 day')
  when 'month' then date(${readings.finishedOn}, 'start of month', '+1 month', '-1 day')
  else ${readings.finishedOn} end`;

export type YearSummary = {
  booksRead: number;
  pagesRead: number;
  minutesRead: number;
  daysRead: number;
  sessions: number;
  /** Dias com alguma sessão com página (base do ritmo em páginas por dia) */
  pagedDays: number;
  /** Sessões com página (audiobooks ficam de fora) */
  pagedSessions: number;
  /** Sessões com a duração registrada */
  timedSessions: number;
};

/** Resumo do ano inteiro. */
export function getYearSummary(db: Database, year: number): YearSummary {
  return getSummaryBetween(db, `${year}-01-01`, `${year}-12-31`);
}

/**
 * Resumo de um período, de `from` a `to` (AAAA-MM-DD, os dois incluídos). Livros
 * contam pela data de término; sessões, pelo dia local. Um término aproximado (só o
 * mês ou o ano) conta se couber inteiro no período.
 */
export function getSummaryBetween(db: Database, from: string, to: string): YearSummary {
  const [bookRow] = db
    .select({ n: sql<number>`count(*)` })
    .from(readings)
    .where(
      and(
        eq(readings.status, 'read'),
        sql`${readings.finishedOn} >= ${from}`,
        sql`${lastFinishedDay} <= ${to}`,
      ),
    )
    .all();

  const day = sql`date(${localStart})`;
  const [sessionRow] = db
    .select({
      pages: sql<number>`coalesce(sum(${pagesInSession}), 0)`,
      minutes: sql<number>`coalesce(sum(${sessions.durationMin}), 0)`,
      days: sql<number>`count(distinct ${day})`,
      sessions: sql<number>`count(*)`,
      pagedDays: sql<number>`count(distinct case when ${sessions.endPage} is not null then ${day} end)`,
      pagedSessions: sql<number>`count(${sessions.endPage})`,
      timedSessions: sql<number>`count(${sessions.durationMin})`,
    })
    .from(sessions)
    .where(sql`${day} between ${from} and ${to}`)
    .all();

  return {
    booksRead: bookRow?.n ?? 0,
    pagesRead: sessionRow?.pages ?? 0,
    minutesRead: sessionRow?.minutes ?? 0,
    daysRead: sessionRow?.days ?? 0,
    sessions: sessionRow?.sessions ?? 0,
    pagedDays: sessionRow?.pagedDays ?? 0,
    pagedSessions: sessionRow?.pagedSessions ?? 0,
    timedSessions: sessionRow?.timedSessions ?? 0,
  };
}

/**
 * Páginas por dia, em média, nos últimos `periodDays` dias (o último mês, se não
 * informado). `null` sem página lida no período.
 */
export function getRecentPace(
  db: Database,
  periodDays: number = RECENT_DAYS,
  today = new Date(),
): number | null {
  const to = toLocalDateString(today);
  const { pagesRead } = getSummaryBetween(db, daysBefore(to, periodDays - 1), to);
  const [first] = db
    .select({ day: sql<string | null>`min(date(${localStart}))` })
    .from(sessions)
    .all();
  return recentPagesPerDay(pagesRead, first?.day ?? null, to, periodDays);
}

export type FinishedDay = { day: string; title: string };

/** Livros terminados no ano, com o dia do término, em ordem de data. Só os de data exata. */
export function getFinishedDays(db: Database, year: number): FinishedDay[] {
  return db
    .select({ day: sql<string>`${readings.finishedOn}`, title: books.title })
    .from(readings)
    .innerJoin(books, eq(books.id, readings.bookId))
    .where(
      and(
        eq(readings.status, 'read'),
        isNull(readings.finishedPrecision),
        sql`substr(${readings.finishedOn}, 1, 4) = ${String(year)}`,
      ),
    )
    .orderBy(readings.finishedOn, readings.id)
    .all();
}

/** Gêneros de cada livro terminado no ano (uma lista por leitura terminada). */
export function getFinishedGenres(db: Database, year: number): string[][] {
  return db
    .select({ genres: books.genres })
    .from(readings)
    .innerJoin(books, eq(books.id, readings.bookId))
    .where(
      and(
        eq(readings.status, 'read'),
        sql`substr(${readings.finishedOn}, 1, 4) = ${String(year)}`,
      ),
    )
    .all()
    .map((r) => r.genres);
}

/** Autores de cada livro terminado no ano (uma lista por leitura terminada). */
export function getFinishedAuthors(db: Database, year: number): string[][] {
  return db
    .select({ authors: books.authors })
    .from(readings)
    .innerJoin(books, eq(books.id, readings.bookId))
    .where(
      and(
        eq(readings.status, 'read'),
        sql`substr(${readings.finishedOn}, 1, 4) = ${String(year)}`,
      ),
    )
    .orderBy(readings.finishedOn, readings.id)
    .all()
    .map((r) => r.authors);
}

/**
 * Todas as leituras terminadas ou abandonadas, de todos os anos, com a página
 * em que pararam. Base da estatística de abandono.
 */
export function getEndedReadings(db: Database): EndedReading[] {
  return db
    .select({
      status: sql<EndedReading['status']>`${readings.status}`,
      genres: books.genres,
      stopPage: sql<
        number | null
      >`coalesce((select max(${sessions.endPage}) from ${sessions} where ${sessions.readingId} = ${readings.id}), ${readings.initialPage})`,
      totalPages: books.totalPages,
    })
    .from(readings)
    .innerJoin(books, eq(books.id, readings.bookId))
    .where(inArray(readings.status, ['read', 'abandoned']))
    .all();
}

/** Todas as sessões, de todos os anos, com os gêneros do livro. Base do ritmo por gênero. */
export function getGenreSessions(db: Database): GenreSession[] {
  return db
    .select({
      genres: books.genres,
      day: sql<string>`date(${localStart})`,
      pages: sql<
        number | null
      >`case when ${sessions.endPage} is not null then ${pagesInSession} end`,
    })
    .from(sessions)
    .innerJoin(readings, eq(readings.id, sessions.readingId))
    .innerJoin(books, eq(books.id, readings.bookId))
    .all();
}

/**
 * Leituras terminadas, de todos os anos, com o dia em que começaram. Sem data
 * de início, vale o dia da primeira sessão, menos nos livros cadastrados já no
 * meio: a primeira sessão deles não é o começo do livro. Um término aproximado fica
 * de fora, porque não dá para contar os dias.
 */
export function getFinishedSpans(db: Database): FinishedSpan[] {
  return db
    .select({
      genres: books.genres,
      startDay: sql<
        string | null
      >`coalesce(${readings.startedOn}, case when coalesce(${readings.initialPage}, 0) = 0 then (select min(date(${localStart})) from ${sessions} where ${sessions.readingId} = ${readings.id}) end)`,
      finishedOn: sql<string>`${readings.finishedOn}`,
    })
    .from(readings)
    .innerJoin(books, eq(books.id, readings.bookId))
    .where(
      and(
        eq(readings.status, 'read'),
        isNotNull(readings.finishedOn),
        isNull(readings.finishedPrecision),
      ),
    )
    .all();
}

/** Quanto foi lido em cada dia do ano, só dos dias com leitura. Base de todos os gráficos. */
export function getDailyReading(db: Database, year: number): DailyReading[] {
  return db
    .select({
      day: sql<string>`date(${localStart})`,
      pages: sql<number>`sum(${pagesInSession})`,
      minutes: sql<number>`coalesce(sum(${sessions.durationMin}), 0)`,
    })
    .from(sessions)
    .where(sql`strftime('%Y', ${localStart}) = ${String(year)}`)
    .groupBy(sql`1`)
    .orderBy(sql`1`)
    .all();
}

/**
 * Livros terminados em cada mês (0 = janeiro ... 11 = dezembro). Ficam de fora os
 * que só têm o ano do término.
 */
export function getFinishedByMonth(db: Database, year: number): number[] {
  const rows = db
    .select({
      month: sql<string>`substr(${readings.finishedOn}, 6, 2)`,
      n: sql<number>`count(*)`,
    })
    .from(readings)
    .where(
      and(
        eq(readings.status, 'read'),
        sql`substr(${readings.finishedOn}, 1, 4) = ${String(year)}`,
        sql`${readings.finishedPrecision} is not 'year'`,
      ),
    )
    .groupBy(sql`1`)
    .all();
  const result = new Array<number>(12).fill(0);
  for (const r of rows) result[Number(r.month) - 1] = r.n;
  return result;
}

/** Anos com leitura registrada ou livro terminado, do mais recente ao mais antigo. */
export function getActiveYears(db: Database, currentYear: number): number[] {
  const fromSessions = db
    .selectDistinct({ year: sql<string>`strftime('%Y', ${localStart})` })
    .from(sessions)
    .all();
  const fromReadings = db
    .selectDistinct({ year: sql<string>`substr(${readings.finishedOn}, 1, 4)` })
    .from(readings)
    .where(and(eq(readings.status, 'read'), isNotNull(readings.finishedOn)))
    .all();
  const years = [...fromSessions, ...fromReadings].map((r) => Number(r.year));
  return [...new Set([currentYear, ...years])].sort((a, b) => b - a);
}

/** Dias (AAAA-MM-DD) em que houve leitura, do mais recente para o mais antigo. */
export function getReadingDays(db: Database): string[] {
  return db
    .selectDistinct({ day: sql<string>`date(${localStart})` })
    .from(sessions)
    .orderBy(sql`1 desc`)
    .all()
    .map((r) => r.day);
}

export type StreakStatus = {
  /** Dias seguidos com leitura até hoje (ou até ontem, se hoje ainda não leu) */
  streak: number;
  readToday: boolean;
};

export function getStreakStatus(db: Database, today = new Date()): StreakStatus {
  const days = new Set(getReadingDays(db));
  const cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const readToday = days.has(toLocalDateString(cursor));
  if (!readToday) cursor.setDate(cursor.getDate() - 1);
  let streak = 0;
  while (days.has(toLocalDateString(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return { streak, readToday };
}

/** Dias seguidos com leitura até hoje (ou até ontem, se hoje ainda não leu). */
export function getCurrentStreak(db: Database, today = new Date()): number {
  return getStreakStatus(db, today).streak;
}

export type CurrentReading = {
  readingId: number;
  title: string;
  authors: string[];
  coverUrl: string | null;
  coverColor: CoverColor | null;
  format: BookFormat;
  totalPages: number | null;
  currentPage: number;
  /** Páginas lidas nesta leitura, somando as sessões */
  pagesRead: number;
  /** Dia local (AAAA-MM-DD) da primeira sessão desta leitura */
  firstDay: string | null;
  /** Data de início informada (AAAA-MM-DD) */
  startedOn: string | null;
  /** Páginas lidas hoje nesta leitura */
  pagesToday: number;
  /** Meta desta leitura (ver `bookGoalPlan`); null sem meta */
  goalPagesPerDay: number | null;
  goalDays: number | null;
  goalUntil: string | null;
};

/** Livros "lendo", começando pelo que tem a sessão mais recente. */
export function getCurrentReadings(db: Database, today = new Date()): CurrentReading[] {
  const ofReading = sql`from ${sessions} where ${sessions.readingId} = ${readings.id}`;
  const lastSessionAt = sql<string>`(select max(${sessions.startedAt}) ${ofReading})`;

  return db
    .select({
      readingId: readings.id,
      title: books.title,
      authors: books.authors,
      coverUrl: books.coverUrl,
      coverColor: books.coverColor,
      format: sql<BookFormat>`coalesce(${readings.format}, ${books.defaultFormat})`,
      totalPages: books.totalPages,
      currentPage: sql<number>`coalesce((select max(${sessions.endPage}) ${ofReading}), ${readings.initialPage}, 0)`,
      pagesRead: sql<number>`(select coalesce(sum(${pagesInSession}), 0) ${ofReading})`,
      firstDay: sql<string | null>`(select min(date(${localStart})) ${ofReading})`,
      startedOn: readings.startedOn,
      pagesToday: sql<number>`(select coalesce(sum(${pagesInSession}), 0) ${ofReading} and date(${localStart}) = ${toLocalDateString(today)})`,
      goalPagesPerDay: readings.goalPagesPerDay,
      goalDays: readings.goalDays,
      goalUntil: readings.goalUntil,
    })
    .from(readings)
    .innerJoin(books, eq(books.id, readings.bookId))
    .where(eq(readings.status, 'reading'))
    .orderBy(desc(lastSessionAt), desc(readings.createdAt))
    .all();
}

/** Quantidade de leituras por status, para a Estante. */
export function getShelfCounts(db: Database) {
  const rows = db
    .select({ status: readings.status, n: sql<number>`count(*)` })
    .from(readings)
    .groupBy(readings.status)
    .all();
  const counts = { want_to_read: 0, reading: 0, read: 0, abandoned: 0 };
  for (const r of rows) counts[r.status] = r.n;
  return counts;
}
