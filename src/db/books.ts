/**
 * Livros da estante: listagem, detalhes, cadastro, edição e exclusão.
 */
import { and, desc, eq, inArray, isNotNull, or, sql } from 'drizzle-orm';

import type { CatalogBook } from '@/lib/book-search';

import type { Database } from './client';
import { toLocalDateString } from './dates';
import {
  books,
  readings,
  sessions,
  type BookFormat,
  type BookSource,
  type CoverColor,
  type DatePrecision,
  type Ownership,
  type ReadingStatus,
} from './schema';
import type { BookGoal } from './stats-math';

export type ShelfItem = {
  readingId: number;
  bookId: number;
  status: ReadingStatus;
  title: string;
  authors: string[];
  totalPages: number | null;
  format: BookFormat;
  currentPage: number;
  startedOn: string | null;
  finishedOn: string | null;
  finishedPrecision: DatePrecision | null;
  coverUrl: string | null;
  coverColor: CoverColor | null;
  /** Nota de 1 a 5 */
  rating: number | null;
  /** Leituras deste livro, contando releituras */
  readingCount: number;
};

/**
 * Leituras com um status (ou todas, sem status). Uma releitura aparece como
 * outro item, do mesmo jeito que conta nas estatísticas. A ordem fica por conta
 * da tela (ver `sortShelf`).
 */
export function getShelfItems(db: Database, status?: ReadingStatus): ShelfItem[] {
  return db
    .select({
      readingId: readings.id,
      bookId: books.id,
      status: readings.status,
      title: books.title,
      authors: books.authors,
      totalPages: books.totalPages,
      format: sql<BookFormat>`coalesce(${readings.format}, ${books.defaultFormat})`,
      currentPage: sql<number>`coalesce((select max(${sessions.endPage}) from ${sessions} where ${sessions.readingId} = ${readings.id}), ${readings.initialPage}, 0)`,
      startedOn: readings.startedOn,
      finishedOn: readings.finishedOn,
      finishedPrecision: readings.finishedPrecision,
      coverUrl: books.coverUrl,
      coverColor: books.coverColor,
      rating: readings.rating,
      readingCount: sql<number>`(select count(*) from ${readings} as r where r.book_id = ${books.id})`,
    })
    .from(readings)
    .innerJoin(books, eq(books.id, readings.bookId))
    .where(status ? eq(readings.status, status) : undefined)
    .all();
}

export type BookInput = {
  title: string;
  authors: string[];
  genres: string[];
  ownership: Ownership | null;
  /** Só aparece se não houver imagem de capa */
  coverColor: CoverColor | null;
  totalPages: number | null;
  format: BookFormat;
  status: ReadingStatus;
  /** AAAA-MM-DD */
  startedOn: string | null;
  /** AAAA-MM-DD */
  finishedOn: string | null;
  /** Preenchida se só se sabe o mês ou o ano do término; null se a data é exata */
  finishedPrecision: DatePrecision | null;
  /** Página em que já estava ao cadastrar; null se não informada */
  initialPage: number | null;
};

/** O que se sabe do livro além do formulário: o resultado da busca ou só o ISBN digitado. */
export type BookOrigin = CatalogBook | { source: 'manual'; isbn: string | null };

/** Cadastra o livro e a primeira leitura dele. */
export function createBook(db: Database, input: BookInput, origin: BookOrigin) {
  const catalog = origin.source === 'manual' ? null : origin;
  db.transaction((tx) => {
    const [book] = tx
      .insert(books)
      .values({
        title: input.title,
        authors: input.authors,
        totalPages: input.totalPages,
        defaultFormat: input.format,
        source: origin.source,
        externalId: catalog?.externalId,
        isbn: origin.isbn,
        coverUrl: catalog?.coverUrl,
        genres: input.genres,
        ownership: input.ownership,
        coverColor: input.coverColor,
        synopsis: catalog?.synopsis,
      })
      .returning({ id: books.id })
      .all();

    tx.insert(readings)
      .values({
        bookId: book.id,
        status: input.status,
        startedOn: input.startedOn,
        finishedOn: input.finishedOn,
        finishedPrecision: input.finishedPrecision,
        initialPage: input.initialPage,
        format: input.format,
      })
      .run();
  });
}

export type ShelvedBook = {
  readingId: number;
  source: string;
  externalId: string | null;
  isbn: string | null;
};

/** Livros cadastrados que dá para reconhecer na busca, com a leitura mais recente de cada um. */
export function getShelvedBooks(db: Database): ShelvedBook[] {
  return db
    .select({
      readingId: sql<number>`max(${readings.id})`,
      source: books.source,
      externalId: books.externalId,
      isbn: books.isbn,
    })
    .from(books)
    .innerJoin(readings, eq(readings.bookId, books.id))
    .where(or(isNotNull(books.externalId), isNotNull(books.isbn)))
    .groupBy(books.id)
    .all();
}

/** Procura um resultado da busca na estante, pelo id na fonte ou pelo ISBN. */
export function findShelved(shelved: ShelvedBook[], book: CatalogBook): ShelvedBook | undefined {
  return shelved.find(
    (s) =>
      (s.source === book.source && s.externalId === book.externalId) ||
      (book.isbn !== null && s.isbn === book.isbn),
  );
}

export type ReadingDetails = BookInput & {
  readingId: number;
  bookId: number;
  rating: number | null;
  /** Meta desta leitura (ver `bookGoalPlan`); null sem meta */
  goalPagesPerDay: number | null;
  goalDays: number | null;
  goalUntil: string | null;
  coverUrl: string | null;
  coverColor: CoverColor | null;
  currentPage: number;
  sessionCount: number;
  pagesRead: number;
  minutesRead: number;
  isbn: string | null;
  source: BookSource;
  externalId: string | null;
  /** Nula: ainda não foi procurada. Vazia: foi procurada e não existe. */
  synopsis: string | null;
  genres: string[];
  ownership: Ownership | null;
  /** Leituras deste livro, contando releituras */
  readingCount: number;
  /** Quantas vezes foi lido até o fim */
  timesRead: number;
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
      finishedPrecision: readings.finishedPrecision,
      initialPage: readings.initialPage,
      rating: readings.rating,
      goalPagesPerDay: readings.goalPagesPerDay,
      goalDays: readings.goalDays,
      goalUntil: readings.goalUntil,
      isbn: books.isbn,
      source: books.source,
      externalId: books.externalId,
      synopsis: books.synopsis,
      genres: books.genres,
      ownership: books.ownership,
      coverUrl: books.coverUrl,
      coverColor: books.coverColor,
    })
    .from(readings)
    .innerJoin(books, eq(books.id, readings.bookId))
    .where(eq(readings.id, readingId))
    .all();
  if (!row) return null;

  const [{ lastPage, ...totals }] = db
    .select({
      lastPage: sql<number | null>`max(${sessions.endPage})`,
      sessionCount: sql<number>`count(*)`,
      pagesRead: sql<number>`coalesce(sum(${sessions.endPage} - ${sessions.startPage}), 0)`,
      minutesRead: sql<number>`coalesce(sum(${sessions.durationMin}), 0)`,
    })
    .from(sessions)
    .where(eq(sessions.readingId, readingId))
    .all();

  const [history] = db
    .select({
      readingCount: sql<number>`count(*)`,
      timesRead: sql<number>`coalesce(sum(${readings.status} = 'read'), 0)`,
    })
    .from(readings)
    .where(eq(readings.bookId, row.bookId))
    .all();

  return { ...row, currentPage: lastPage ?? row.initialPage ?? 0, ...totals, ...history };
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
        genres: input.genres,
        ownership: input.ownership,
        coverColor: input.coverColor,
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
        finishedPrecision: input.finishedPrecision,
        initialPage: input.initialPage,
        format: input.format,
      })
      .where(eq(readings.id, readingId))
      .run();
  });
}

/** Livros em leitura ou na fila que têm meta. Os em leitura vêm antes. */
export function getReadingsWithGoal(db: Database): ReadingDetails[] {
  return db
    .select({ id: readings.id })
    .from(readings)
    .where(
      and(
        inArray(readings.status, ['reading', 'want_to_read']),
        or(
          isNotNull(readings.goalPagesPerDay),
          isNotNull(readings.goalDays),
          isNotNull(readings.goalUntil),
        ),
      ),
    )
    .orderBy(sql`${readings.status} = 'want_to_read'`, desc(readings.id))
    .all()
    .flatMap(({ id }) => getReadingDetails(db, id) ?? []);
}

/** Guarda a sinopse encontrada; `null` marca que foi procurada e não existe. */
export function saveSynopsis(db: Database, bookId: number, synopsis: string | null) {
  db.update(books)
    .set({ synopsis: synopsis ?? '' })
    .where(eq(books.id, bookId))
    .run();
}

export type ReadingDates = Pick<
  BookInput,
  'status' | 'startedOn' | 'finishedOn' | 'finishedPrecision'
>;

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
): Omit<ReadingDates, 'status'> {
  const todayIso = toLocalDateString(today);
  switch (next) {
    case 'want_to_read':
      return { startedOn: null, finishedOn: null, finishedPrecision: null };
    case 'reading':
      return {
        startedOn: current.startedOn ?? (current.status === 'want_to_read' ? todayIso : null),
        finishedOn: null,
        finishedPrecision: null,
      };
    case 'read':
    case 'abandoned':
      return {
        startedOn: current.startedOn,
        finishedOn: current.status === 'reading' ? todayIso : current.finishedOn,
        finishedPrecision: current.status === 'reading' ? null : current.finishedPrecision,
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

/** Nota de 1 a 5 da leitura; `null` tira a nota. */
export function setRating(db: Database, readingId: number, rating: number | null) {
  db.update(readings).set({ rating }).where(eq(readings.id, readingId)).run();
}

/** Meta da leitura: páginas por dia e um prazo, em dias ou até uma data. Tudo `null` tira a meta. */
export function setReadingGoal(
  db: Database,
  readingId: number,
  goal: BookGoal,
) {
  db.update(readings)
    .set({ goalPagesPerDay: goal.pagesPerDay, goalDays: goal.days, goalUntil: goal.until })
    .where(eq(readings.id, readingId))
    .run();
}

/** Marca que o livro lido terminou hoje. */
export function setFinishedToday(db: Database, readingId: number) {
  db.update(readings)
    .set({ finishedOn: toLocalDateString(new Date()), finishedPrecision: null })
    .where(and(eq(readings.id, readingId), eq(readings.status, 'read')))
    .run();
}

/** Começa uma releitura (uma nova leitura do mesmo livro) e devolve o id dela. */
export function startReread(
  db: Database,
  { bookId, format }: { bookId: number; format: BookFormat },
): number {
  return db
    .insert(readings)
    .values({ bookId, format, status: 'reading', startedOn: toLocalDateString(new Date()) })
    .returning({ id: readings.id })
    .get().id;
}

/**
 * Exclui a leitura e as sessões dela (chave estrangeira em cascata). Se era a
 * única leitura do livro, exclui também o livro.
 */
export function deleteReading(
  db: Database,
  { readingId, bookId }: { readingId: number; bookId: number },
) {
  db.transaction((tx) => {
    tx.delete(readings).where(eq(readings.id, readingId)).run();
    const others = tx
      .select({ id: readings.id })
      .from(readings)
      .where(eq(readings.bookId, bookId))
      .all();
    if (others.length === 0) tx.delete(books).where(eq(books.id, bookId)).run();
  });
}
