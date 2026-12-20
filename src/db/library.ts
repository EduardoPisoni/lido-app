/**
 * Livros e estante: adicionar, listar por status, mudar status e remover.
 */
import { and, desc, eq, inArray, or, sql } from 'drizzle-orm';

import type { Database } from './client';
import { toLocalDateString } from './dates';
import {
  books,
  readings,
  sessions,
  type BookFormat,
  type BookSource,
  type ReadingStatus,
} from './schema';

export type BookInput = {
  title: string;
  authors: string[];
  isbn: string | null;
  totalPages: number | null;
  coverUrl: string | null;
  genres: string[];
  defaultFormat?: BookFormat;
  source: BookSource;
  externalId: string | null;
};

const today = () => toLocalDateString(new Date());

/** Datas de início e fim coerentes com o status escolhido. */
function datesForStatus(status: ReadingStatus, current?: { startedOn: string | null; finishedOn: string | null }) {
  switch (status) {
    case 'want_to_read':
      return { startedOn: null, finishedOn: null };
    case 'reading':
      return { startedOn: current?.startedOn ?? today(), finishedOn: null };
    case 'read':
    case 'abandoned':
      return { startedOn: current?.startedOn ?? null, finishedOn: current?.finishedOn ?? today() };
  }
}

/** Procura um livro já cadastrado pelo id externo ou pelo ISBN. */
function findExistingBook(db: Database, input: BookInput) {
  const conditions = [];
  if (input.externalId) {
    conditions.push(and(eq(books.source, input.source), eq(books.externalId, input.externalId)));
  }
  if (input.isbn) conditions.push(eq(books.isbn, input.isbn));
  if (conditions.length === 0) return null;
  const [row] = db.select({ id: books.id }).from(books).where(or(...conditions)).limit(1).all();
  return row ?? null;
}

/**
 * Adiciona um livro à estante com o status escolhido e devolve o id da leitura.
 * Se o livro já existir no catálogo, reaproveita o cadastro.
 *
 * "Já li" (status `read`) ao adicionar NÃO recebe data de conclusão: é
 * histórico antigo e não deve contar como lido neste ano. A tela do livro tem
 * um botão para marcar que terminou hoje.
 */
export function addBookToShelf(db: Database, input: BookInput, status: ReadingStatus): number {
  // O SQLite do aparelho é síncrono: a busca pelo livro existente e a
  // gravação não se intercalam com outras escritas.
  const existing = findExistingBook(db, input);
  return db.transaction((tx) => {
    const bookId =
      existing?.id ??
      tx
        .insert(books)
        .values({
          title: input.title.trim(),
          authors: input.authors,
          isbn: input.isbn,
          totalPages: input.totalPages,
          coverUrl: input.coverUrl,
          genres: input.genres,
          defaultFormat: input.defaultFormat ?? 'physical',
          source: input.source,
          externalId: input.externalId,
        })
        .returning({ id: books.id })
        .get().id;

    const dates =
      status === 'read' ? { startedOn: null, finishedOn: null } : datesForStatus(status);
    const [book] = tx
      .select({ format: books.defaultFormat })
      .from(books)
      .where(eq(books.id, bookId))
      .all();

    return tx
      .insert(readings)
      .values({ bookId, status, format: book?.format ?? 'physical', ...dates })
      .returning({ id: readings.id })
      .get().id;
  });
}

/**
 * Para cada resultado de busca já presente na estante, devolve o id da leitura
 * mais recente (chave = `key` do resultado).
 */
export function findShelfMatches(
  db: Database,
  results: { key: string; source: BookSource; externalId: string; isbn: string | null }[],
): Map<string, number> {
  const matches = new Map<string, number>();
  if (results.length === 0) return matches;
  const externalIds = results.map((r) => r.externalId);
  const isbns = results.flatMap((r) => (r.isbn ? [r.isbn] : []));

  const rows = db
    .select({
      readingId: sql<number>`max(${readings.id})`,
      source: books.source,
      externalId: books.externalId,
      isbn: books.isbn,
    })
    .from(books)
    .innerJoin(readings, eq(readings.bookId, books.id))
    .where(
      or(
        inArray(books.externalId, externalIds),
        isbns.length ? inArray(books.isbn, isbns) : undefined,
      ),
    )
    .groupBy(books.id)
    .all();

  for (const r of results) {
    const hit = rows.find(
      (row) =>
        (row.source === r.source && row.externalId === r.externalId) ||
        (r.isbn !== null && row.isbn === r.isbn),
    );
    if (hit) matches.set(r.key, hit.readingId);
  }
  return matches;
}

export type ShelfItem = {
  readingId: number;
  bookId: number;
  title: string;
  authors: string[];
  coverUrl: string | null;
  totalPages: number | null;
  currentPage: number;
  startedOn: string | null;
  finishedOn: string | null;
  rating: number | null;
};

const lastPageSql = sql<number>`(select coalesce(max(${sessions.endPage}), 0) from ${sessions} where ${sessions.readingId} = ${readings.id})`;
const lastSessionSql = sql<string>`(select max(${sessions.startedAt}) from ${sessions} where ${sessions.readingId} = ${readings.id})`;

/** Livros de uma prateleira, na ordem mais útil para cada status. */
export function getShelf(db: Database, status: ReadingStatus): ShelfItem[] {
  const order =
    status === 'reading'
      ? [desc(lastSessionSql), desc(readings.id)]
      : status === 'want_to_read'
        ? [desc(readings.id)]
        : [desc(sql`coalesce(${readings.finishedOn}, '')`), desc(readings.id)];

  return db
    .select({
      readingId: readings.id,
      bookId: books.id,
      title: books.title,
      authors: books.authors,
      coverUrl: books.coverUrl,
      totalPages: books.totalPages,
      currentPage: lastPageSql,
      startedOn: readings.startedOn,
      finishedOn: readings.finishedOn,
      rating: readings.rating,
    })
    .from(readings)
    .innerJoin(books, eq(books.id, readings.bookId))
    .where(eq(readings.status, status))
    .orderBy(...order)
    .all();
}

export type ReadingDetail = {
  readingId: number;
  bookId: number;
  status: ReadingStatus;
  startedOn: string | null;
  finishedOn: string | null;
  format: BookFormat | null;
  title: string;
  authors: string[];
  isbn: string | null;
  totalPages: number | null;
  coverUrl: string | null;
  genres: string[];
  source: BookSource;
  currentPage: number;
  sessionCount: number;
  pagesRead: number;
  minutesRead: number;
  /** Quantas vezes o livro já foi lido até o fim (conta releituras) */
  timesRead: number;
};

export function getReadingDetail(db: Database, readingId: number): ReadingDetail | null {
  const [row] = db
    .select({
      readingId: readings.id,
      bookId: books.id,
      status: readings.status,
      startedOn: readings.startedOn,
      finishedOn: readings.finishedOn,
      format: readings.format,
      title: books.title,
      authors: books.authors,
      isbn: books.isbn,
      totalPages: books.totalPages,
      coverUrl: books.coverUrl,
      genres: books.genres,
      source: books.source,
      currentPage: lastPageSql,
    })
    .from(readings)
    .innerJoin(books, eq(books.id, readings.bookId))
    .where(eq(readings.id, readingId))
    .all();
  if (!row) return null;

  const [agg] = db
    .select({
      n: sql<number>`count(*)`,
      pages: sql<number>`coalesce(sum(${sessions.endPage} - ${sessions.startPage}), 0)`,
      minutes: sql<number>`coalesce(sum(${sessions.durationMin}), 0)`,
    })
    .from(sessions)
    .where(eq(sessions.readingId, readingId))
    .all();

  const [times] = db
    .select({ n: sql<number>`count(*)` })
    .from(readings)
    .where(and(eq(readings.bookId, row.bookId), eq(readings.status, 'read')))
    .all();

  return {
    ...row,
    sessionCount: agg?.n ?? 0,
    pagesRead: agg?.pages ?? 0,
    minutesRead: agg?.minutes ?? 0,
    timesRead: times?.n ?? 0,
  };
}

/** Muda o status e ajusta as datas de início e conclusão. */
export function setReadingStatus(db: Database, readingId: number, status: ReadingStatus) {
  const [current] = db
    .select({ startedOn: readings.startedOn, finishedOn: readings.finishedOn, status: readings.status })
    .from(readings)
    .where(eq(readings.id, readingId))
    .all();
  if (!current || current.status === status) return;
  // Ao sair de "lido/abandonado", a data de conclusão antiga deixa de valer.
  const keepFinished = current.status === 'read' || current.status === 'abandoned';
  const dates = datesForStatus(status, {
    startedOn: current.startedOn,
    finishedOn: keepFinished && status !== 'reading' ? current.finishedOn : null,
  });
  db.update(readings)
    .set({ status, ...dates })
    .where(eq(readings.id, readingId))
    .run();
}

/** Define a data de conclusão (AAAA-MM-DD). Usado em "Terminei hoje". */
export function setFinishedOn(db: Database, readingId: number, date: string | null) {
  db.update(readings).set({ finishedOn: date }).where(eq(readings.id, readingId)).run();
}

/** Começa uma releitura: nova leitura do mesmo livro, com status "lendo". */
export function startReread(db: Database, bookId: number): number {
  const [book] = db.select({ format: books.defaultFormat }).from(books).where(eq(books.id, bookId)).all();
  return db
    .insert(readings)
    .values({ bookId, status: 'reading', startedOn: today(), format: book?.format ?? 'physical' })
    .returning({ id: readings.id })
    .get().id;
}

/**
 * Remove a leitura (e as sessões dela). Se o livro não tiver mais nenhuma
 * leitura, apaga também o cadastro do livro.
 */
export function removeReading(db: Database, readingId: number) {
  db.transaction((tx) => {
    const [row] = tx
      .select({ bookId: readings.bookId })
      .from(readings)
      .where(eq(readings.id, readingId))
      .all();
    if (!row) return;
    tx.delete(readings).where(eq(readings.id, readingId)).run();
    const [left] = tx
      .select({ n: sql<number>`count(*)` })
      .from(readings)
      .where(eq(readings.bookId, row.bookId))
      .all();
    if ((left?.n ?? 0) === 0) tx.delete(books).where(eq(books.id, row.bookId)).run();
  });
}
