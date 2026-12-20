/**
 * Livros da estante: listagem, detalhes, cadastro, edição e exclusão.
 */
import { desc, eq, sql } from 'drizzle-orm';

import type { Database } from './client';
import { toLocalDateString } from './dates';
import { books, readings, sessions, type BookFormat, type ReadingStatus } from './schema';

export type ShelfItem = {
  readingId: number;
  title: string;
  authors: string[];
  totalPages: number | null;
  format: BookFormat;
  currentPage: number;
  finishedOn: string | null;
};

/**
 * Leituras com um status. Uma releitura aparece como outro item, do mesmo jeito
 * que conta nas estatísticas.
 */
export function getShelfItems(db: Database, status: ReadingStatus): ShelfItem[] {
  return db
    .select({
      readingId: readings.id,
      title: books.title,
      authors: books.authors,
      totalPages: books.totalPages,
      format: sql<BookFormat>`coalesce(${readings.format}, ${books.defaultFormat})`,
      currentPage: sql<number>`(select coalesce(max(${sessions.endPage}), 0) from ${sessions} where ${sessions.readingId} = ${readings.id})`,
      finishedOn: readings.finishedOn,
    })
    .from(readings)
    .innerJoin(books, eq(books.id, readings.bookId))
    .where(eq(readings.status, status))
    // Terminados mais recentes primeiro (sem data por último); nos demais, os últimos adicionados.
    .orderBy(desc(readings.finishedOn), desc(readings.id))
    .all();
}

export type BookInput = {
  title: string;
  authors: string[];
  totalPages: number | null;
  format: BookFormat;
  status: ReadingStatus;
  /** AAAA-MM-DD */
  startedOn: string | null;
  /** AAAA-MM-DD */
  finishedOn: string | null;
};

/** Cadastra o livro e a primeira leitura dele. */
export function createManualBook(db: Database, input: BookInput) {
  db.transaction((tx) => {
    const [book] = tx
      .insert(books)
      .values({
        title: input.title,
        authors: input.authors,
        totalPages: input.totalPages,
        defaultFormat: input.format,
        source: 'manual',
      })
      .returning({ id: books.id })
      .all();

    tx.insert(readings)
      .values({
        bookId: book.id,
        status: input.status,
        startedOn: input.startedOn,
        finishedOn: input.finishedOn,
        format: input.format,
      })
      .run();
  });
}

export type ReadingDetails = BookInput & {
  readingId: number;
  bookId: number;
  rating: number | null;
  currentPage: number;
  sessionCount: number;
  pagesRead: number;
  minutesRead: number;
};

/** Uma leitura com os dados do livro e o resumo das sessões. */
export function getReadingDetails(db: Database, readingId: number): ReadingDetails | null {
  const [row] = db
    .select({
      readingId: readings.id,
      bookId: books.id,
      title: books.title,
      authors: books.authors,
      totalPages: books.totalPages,
      format: sql<BookFormat>`coalesce(${readings.format}, ${books.defaultFormat})`,
      status: readings.status,
      startedOn: readings.startedOn,
      finishedOn: readings.finishedOn,
      rating: readings.rating,
    })
    .from(readings)
    .innerJoin(books, eq(books.id, readings.bookId))
    .where(eq(readings.id, readingId))
    .all();
  if (!row) return null;

  const [totals] = db
    .select({
      currentPage: sql<number>`coalesce(max(${sessions.endPage}), 0)`,
      sessionCount: sql<number>`count(*)`,
      pagesRead: sql<number>`coalesce(sum(${sessions.endPage} - ${sessions.startPage}), 0)`,
      minutesRead: sql<number>`coalesce(sum(${sessions.durationMin}), 0)`,
    })
    .from(sessions)
    .where(eq(sessions.readingId, readingId))
    .all();

  return { ...row, ...totals };
}

/** Salva a edição do livro e da leitura. */
export function updateBook(
  db: Database,
  { bookId, readingId }: { bookId: number; readingId: number },
  input: BookInput,
) {
  db.transaction((tx) => {
    tx.update(books)
      .set({
        title: input.title,
        authors: input.authors,
        totalPages: input.totalPages,
        defaultFormat: input.format,
      })
      .where(eq(books.id, bookId))
      .run();
    tx.update(readings)
      .set({
        status: input.status,
        startedOn: input.startedOn,
        finishedOn: input.finishedOn,
        format: input.format,
      })
      .where(eq(readings.id, readingId))
      .run();
  });
}

type ReadingDates = Pick<BookInput, 'status' | 'startedOn' | 'finishedOn'>;

/**
 * Datas da leitura depois de trocar o status.
 *
 * Só quem estava "lendo" termina (ou abandona) hoje. Um livro que sai de "quero
 * ler" direto para "lido" pode ter sido lido há anos, então fica sem data.
 */
export function datesForStatus(
  current: ReadingDates,
  next: ReadingStatus,
  today = new Date(),
): Pick<ReadingDates, 'startedOn' | 'finishedOn'> {
  const todayIso = toLocalDateString(today);
  switch (next) {
    case 'want_to_read':
      return { startedOn: null, finishedOn: null };
    case 'reading':
      return {
        startedOn: current.startedOn ?? (current.status === 'want_to_read' ? todayIso : null),
        finishedOn: null,
      };
    case 'read':
    case 'abandoned':
      return {
        startedOn: current.startedOn,
        finishedOn: current.status === 'reading' ? todayIso : current.finishedOn,
      };
  }
}

export function setReadingStatus(
  db: Database,
  reading: ReadingDates & { readingId: number },
  next: ReadingStatus,
) {
  db.update(readings)
    .set({ status: next, ...datesForStatus(reading, next) })
    .where(eq(readings.id, reading.readingId))
    .run();
}

/** Exclui o livro. Leituras e sessões dele são apagadas junto (chave estrangeira em cascata). */
export function deleteBook(db: Database, bookId: number) {
  db.delete(books).where(eq(books.id, bookId)).run();
}
