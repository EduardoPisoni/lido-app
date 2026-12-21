/**
 * Anotações e citações de um livro.
 */
import { desc, eq } from 'drizzle-orm';

import type { Database } from './client';
import { notes, type Note, type NoteKind } from './schema';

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
