/**
 * Resumo do ano para compartilhar como imagem. Junta números que as
 * Estatísticas já calculam, mais o livro favorito, as capas e as metas do ano.
 */
import { and, desc, eq, isNotNull, sql } from 'drizzle-orm';

import { genreLabel } from '@/lib/genres';

import type { Database } from './client';
import { toLocalDateString } from './dates';
import { getGoalsInYear, type GoalProgress } from './goals';
import { books, readings } from './schema';
import { getDailyReading, getFinishedAuthors, getFinishedGenres, getYearSummary } from './stats';
import { longestStreak, sumByMonth, topAuthors, topGenres, type Metric } from './stats-math';

export type YearReview = {
  year: number;
  booksRead: number;
  pagesRead: number;
  hoursRead: number;
  daysRead: number;
  /** Mês com mais leitura (0 = janeiro), medido em páginas; em minutos se não houver páginas */
  bestMonth: { month: number; value: number; metric: Metric } | null;
  /** Maior sequência de dias seguidos dentro do ano */
  longestStreak: number;
  topGenre: string | null;
  /** Só com dois livros ou mais: com um de cada autor, não há um mais lido */
  topAuthor: string | null;
  /** O de maior nota entre os terminados no ano; no empate, o terminado por último */
  favorite: { title: string; authors: string[]; rating: number } | null;
  /** Capas dos livros terminados no ano, do último para o primeiro */
  covers: string[];
  /**
   * Metas que terminam no ano e já começaram. Uma que vira o ano entra só no resumo
   * do ano em que termina, quando o resultado é conhecido.
   */
  goals: GoalProgress[];
};

const MAX_COVERS = 6;

export function getYearReview(
  db: Database,
  year: number,
  today = toLocalDateString(new Date()),
): YearReview {
  const summary = getYearSummary(db, year);
  const daily = getDailyReading(db, year);

  const metric: Metric = summary.pagesRead > 0 ? 'pages' : 'minutes';
  const months = sumByMonth(daily, metric);
  const best = Math.max(...months);
  const bestMonth = best > 0 ? { month: months.indexOf(best), value: best, metric } : null;

  const finishedInYear = and(
    eq(readings.status, 'read'),
    sql`substr(${readings.finishedOn}, 1, 4) = ${String(year)}`,
  );

  const [favorite] = db
    .select({ title: books.title, authors: books.authors, rating: sql<number>`${readings.rating}` })
    .from(readings)
    .innerJoin(books, eq(books.id, readings.bookId))
    .where(and(finishedInYear, isNotNull(readings.rating)))
    .orderBy(desc(readings.rating), desc(readings.finishedOn), desc(readings.id))
    .limit(1)
    .all();

  const covers = db
    .select({ url: sql<string>`${books.coverUrl}` })
    .from(readings)
    .innerJoin(books, eq(books.id, readings.bookId))
    .where(and(finishedInYear, isNotNull(books.coverUrl)))
    .orderBy(desc(readings.finishedOn), desc(readings.id))
    .limit(MAX_COVERS)
    .all()
    .map((r) => r.url);

  const [author] = topAuthors(getFinishedAuthors(db, year), 1);

  return {
    year,
    booksRead: summary.booksRead,
    pagesRead: summary.pagesRead,
    hoursRead: Math.round(summary.minutesRead / 60),
    daysRead: summary.daysRead,
    bestMonth,
    longestStreak: longestStreak(daily.map((d) => d.day))?.length ?? 0,
    topGenre: topGenres(getFinishedGenres(db, year), genreLabel, 1)[0]?.genre ?? null,
    topAuthor: author && author.count > 1 ? author.author : null,
    favorite: favorite ?? null,
    covers,
    goals: getGoalsInYear(db, year).filter(
      (goal) => goal.endsOn <= `${year}-12-31` && goal.startsOn <= today,
    ),
  };
}
