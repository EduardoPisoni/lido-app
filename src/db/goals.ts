/**
 * Metas gerais de leitura (livros e páginas), cada uma num período. Pode haver
 * várias em andamento. As que terminam continuam guardadas, como histórico.
 */
import { and, asc, desc, eq, gt, gte, lt, lte } from 'drizzle-orm';

import type { Database } from './client';
import { goals, type Goal } from './schema';
import { getSummaryBetween } from './stats';
import { daysBefore } from './stats-math';

export type GoalInput = Omit<Goal, 'id'>;

/** Uma meta com o que já foi lido no período dela. */
export type GoalProgress = Goal & { booksRead: number; pagesRead: number };

/** Por quantos dias Hoje mostra o resultado de uma meta encerrada. */
const RESULT_DAYS = 7;

function withProgress(db: Database, goal: Goal): GoalProgress {
  const { booksRead, pagesRead } = getSummaryBetween(db, goal.startsOn, goal.endsOn);
  return { ...goal, booksRead, pagesRead };
}

export function getGoal(db: Database, id: number): Goal | null {
  return db.select().from(goals).where(eq(goals.id, id)).get() ?? null;
}

/** Metas em andamento em `today`, da que termina primeiro para a última. */
export function getActiveGoals(db: Database, today: string): GoalProgress[] {
  return db
    .select()
    .from(goals)
    .where(and(lte(goals.startsOn, today), gte(goals.endsOn, today)))
    .orderBy(asc(goals.endsOn), asc(goals.id))
    .all()
    .map((goal) => withProgress(db, goal));
}

/** Metas que ainda vão começar, da mais próxima para a mais distante. */
export function getUpcomingGoals(db: Database, today: string): GoalProgress[] {
  return db
    .select()
    .from(goals)
    .where(gt(goals.startsOn, today))
    .orderBy(asc(goals.startsOn), asc(goals.id))
    .all()
    .map((goal) => withProgress(db, goal));
}

/** Metas encerradas antes de `today`, das mais recentes para as mais antigas. */
export function getEndedGoals(db: Database, today: string): GoalProgress[] {
  return db
    .select()
    .from(goals)
    .where(lt(goals.endsOn, today))
    .orderBy(desc(goals.endsOn), desc(goals.id))
    .all()
    .map((goal) => withProgress(db, goal));
}

/** Metas encerradas que terminaram há poucos dias. */
export function getJustEndedGoals(db: Database, today: string): GoalProgress[] {
  const since = daysBefore(today, RESULT_DAYS);
  return getEndedGoals(db, today).filter((goal) => goal.endsOn >= since);
}

/** Metas com algum dia no ano, encerradas ou não, da que termina por último para a primeira. */
export function getGoalsInYear(db: Database, year: number): GoalProgress[] {
  return db
    .select()
    .from(goals)
    .where(and(lte(goals.startsOn, `${year}-12-31`), gte(goals.endsOn, `${year}-01-01`)))
    .orderBy(desc(goals.endsOn), desc(goals.id))
    .all()
    .map((goal) => withProgress(db, goal));
}

/**
 * Metas feitas para o ano: as que começam nele ou que o cobrem até o fim. Uma que
 * só termina no começo do ano é ainda do ano anterior.
 */
export function getGoalsForYear(db: Database, year: number): GoalProgress[] {
  return getGoalsInYear(db, year).filter(
    (goal) => goal.startsOn >= `${year}-01-01` || goal.endsOn >= `${year}-12-31`,
  );
}

/** Cria uma meta ou, com `id`, muda a que existe. */
export function saveGoal(db: Database, goal: GoalInput, id?: number) {
  if (id === undefined) db.insert(goals).values(goal).run();
  else db.update(goals).set(goal).where(eq(goals.id, id)).run();
}

export function deleteGoal(db: Database, id: number) {
  db.delete(goals).where(eq(goals.id, id)).run();
}
