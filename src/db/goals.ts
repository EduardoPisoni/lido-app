/**
 * Meta de leitura de cada ano. A consulta fica em stats.ts (`getGoal`).
 */
import { eq } from 'drizzle-orm';

import type { Database } from './client';
import { goals } from './schema';

/** Cria a meta do ano ou substitui a que existe. */
export function saveGoal(
  db: Database,
  goal: { year: number; booksTarget: number; pagesTarget: number | null },
) {
  const { booksTarget, pagesTarget } = goal;
  db.insert(goals)
    .values(goal)
    .onConflictDoUpdate({ target: goals.year, set: { booksTarget, pagesTarget } })
    .run();
}

export function deleteGoal(db: Database, year: number) {
  db.delete(goals).where(eq(goals.year, year)).run();
}
