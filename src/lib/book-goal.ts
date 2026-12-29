import type { ReadingDetails } from '@/db/books';
import { toLocalDateString } from '@/db/dates';
import { sessionDay, type ExistingSession } from '@/db/session-plan';
import { bookGoalPlan, type BookGoal } from '@/db/stats-math';

/**
 * Dia em que a leitura começou: o informado ou o da primeira sessão. `null` se
 * ainda não começou.
 */
export function readingStartDay(book: ReadingDetails, sessions: ExistingSession[]): string | null {
  if (book.status === 'want_to_read') return null;
  return book.startedOn ?? (sessions.length > 0 ? sessionDay(sessions[0]) : null);
}

/** A meta que vale para o livro, ou `null` se não há nenhuma. */
export function activeBookGoal(book: ReadingDetails): BookGoal | null {
  const goal = {
    // Um livro que virou audiobook depois não tem como cumprir uma meta em páginas.
    pagesPerDay: book.format === 'audiobook' ? null : book.goalPagesPerDay,
    days: book.goalDays,
    until: book.goalUntil,
  };
  return goal.pagesPerDay === null && goal.days === null && goal.until === null ? null : goal;
}

/** Situação de hoje da meta `goal` neste livro, com o que já foi lido. */
export function planBookGoal(goal: BookGoal, book: ReadingDetails, sessions: ExistingSession[]) {
  const today = toLocalDateString(new Date());
  const pagesToday = sessions
    .filter((s) => sessionDay(s) === today && s.endPage !== null)
    .reduce((sum, s) => sum + s.endPage! - (s.startPage ?? 0), 0);
  const plan = bookGoalPlan(
    goal,
    {
      totalPages: book.format === 'audiobook' ? null : book.totalPages,
      currentPage: book.currentPage,
      pagesToday,
      startDay: readingStartDay(book, sessions),
    },
    today,
  );
  return { ...plan, pagesToday };
}
