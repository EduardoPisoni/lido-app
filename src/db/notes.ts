/**
 * Anotações e citações de um livro.
 */
import { count, desc, eq, sql } from 'drizzle-orm';

import type { Database } from './client';
import { books, notes, readings, type Note, type NoteKind } from './schema';

export type NoteInput = { kind: NoteKind; text: string; page: number | null };

/** Anotações do livro, das mais recentes para as mais antigas. */
export function getBookNotes(db: Database, bookId: number): Note[] {
  return db
    .select()
    .from(notes)
    .where(eq(notes.bookId, bookId))
    .orderBy(desc(notes.createdAt), desc(notes.id))
    .all();
}

export function getNote(db: Database, noteId: number): Note | null {
  return db.select().from(notes).where(eq(notes.id, noteId)).get() ?? null;
}

export function createNote(db: Database, bookId: number, input: NoteInput) {
  db.insert(notes)
    .values({ bookId, ...input })
    .run();
}

export function updateNote(db: Database, noteId: number, input: NoteInput) {
  db.update(notes).set(input).where(eq(notes.id, noteId)).run();
}

export function deleteNote(db: Database, noteId: number) {
  db.delete(notes).where(eq(notes.id, noteId)).run();
}

export type QuoteWithBook = {
  id: number;
  text: string;
  page: number | null;
  createdAt: string;
  title: string;
  authors: string[];
  /** Leitura mais recente do livro, que é o que a página do livro abre */
  readingId: number;
};

const quoteColumns = {
  id: notes.id,
  text: notes.text,
  page: notes.page,
  createdAt: notes.createdAt,
  title: books.title,
  authors: books.authors,
  readingId: sql<number>`(select max(${readings.id}) from ${readings} where ${readings.bookId} = ${books.id})`,
};

/** Citações de todos os livros, das mais recentes para as mais antigas. */
export function getQuotes(db: Database): QuoteWithBook[] {
  return db
    .select(quoteColumns)
    .from(notes)
    .innerJoin(books, eq(books.id, notes.bookId))
    .where(eq(notes.kind, 'quote'))
    .orderBy(desc(notes.createdAt), desc(notes.id))
    .all();
}

/**
 * Uma citação por dia, passando por todas antes de repetir: no dia N mostra a
 * citação N (contando da mais antiga), e volta ao começo depois da última.
 * Assim citações antigas reaparecem, em vez de ficar sempre a mais nova.
 */
export function getQuoteOfTheDay(db: Database, today = new Date()): QuoteWithBook | null {
  const [{ n }] = db.select({ n: count() }).from(notes).where(eq(notes.kind, 'quote')).all();
  if (n === 0) return null;
  const dayNumber = Math.floor(
    Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) / 86_400_000,
  );
  return (
    db
      .select(quoteColumns)
      .from(notes)
      .innerJoin(books, eq(books.id, notes.bookId))
      .where(eq(notes.kind, 'quote'))
      .orderBy(notes.createdAt, notes.id)
      .limit(1)
      .offset(dayNumber % n)
      .get() ?? null
  );
}
