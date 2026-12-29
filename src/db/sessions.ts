/**
 * Registro de sessões de leitura.
 */
import { asc, desc, eq, sql } from 'drizzle-orm';

import type { Database } from './client';
import { currentTimeZone, utcOffsetMinutes } from './dates';
import type { Place } from './locations';
import { books, locations, readings, sessions, type BookFormat } from './schema';
import { findNeighbors, sessionDay, sessionStart, type ExistingSession } from './session-plan';

export type ActiveReading = {
  readingId: number;
  title: string;
  totalPages: number | null;
  /** Página em que já estava ao cadastrar; null se não informada */
  initialPage: number | null;
  format: BookFormat;
};

/** Livros em leitura, começando pelo que tem a sessão mais recente. */
export function getActiveReadings(db: Database): ActiveReading[] {
  const lastSessionAt = sql`(select max(${sessions.startedAt}) from ${sessions} where ${sessions.readingId} = ${readings.id})`;
  return db
    .select({
      readingId: readings.id,
      title: books.title,
      totalPages: books.totalPages,
      initialPage: readings.initialPage,
      format: sql<BookFormat>`coalesce(${readings.format}, ${books.defaultFormat})`,
    })
    .from(readings)
    .innerJoin(books, eq(books.id, readings.bookId))
    .where(eq(readings.status, 'reading'))
    .orderBy(desc(lastSessionAt), desc(readings.createdAt))
    .all();
}

/** Sessões de uma leitura, da mais antiga para a mais recente. */
export function getReadingSessions(
  db: Pick<Database, 'select'>,
  readingId: number,
): ExistingSession[] {
  return db
    .select({
      id: sessions.id,
      startedAt: sessions.startedAt,
      utcOffsetMin: sessions.utcOffsetMin,
      startPage: sessions.startPage,
      endPage: sessions.endPage,
      durationMin: sessions.durationMin,
      location: sessions.location,
      customLocation: locations.name,
    })
    .from(sessions)
    .leftJoin(locations, eq(locations.id, sessions.locationId))
    .where(eq(sessions.readingId, readingId))
    .orderBy(asc(sessions.startedAt))
    .all();
}

export type SessionInput = {
  readingId: number;
  /** Dia da leitura (AAAA-MM-DD) */
  day: string;
  /** Página de partida. Só vale quando não há sessão anterior. */
  firstPage: number;
  /** Nula em audiobooks */
  endPage: number | null;
  durationMin: number | null;
  /** Onde leu (opcional) */
  place: Place;
  /** Marca o livro como lido */
  finished: boolean;
};

export function registerSession(db: Database, input: SessionInput) {
  db.transaction((tx) => {
    const existing = getReadingSessions(tx, input.readingId);
    const { previous, next } = findNeighbors(existing, input.day);
    const startedAt = sessionStart(existing, input.day, input.durationMin);
    const { endPage } = input;

    tx.insert(sessions)
      .values({
        readingId: input.readingId,
        startedAt: startedAt.toISOString(),
        timeZone: currentTimeZone(),
        utcOffsetMin: utcOffsetMinutes(startedAt),
        startPage: endPage === null ? null : (previous?.endPage ?? input.firstPage),
        endPage,
        durationMin: input.durationMin,
        ...input.place,
      })
      .run();

    // Dia esquecido: a sessão seguinte deixa de contar as páginas que passaram para esta.
    if (endPage !== null && next && endPage > (next.startPage ?? 0)) {
      tx.update(sessions).set({ startPage: endPage }).where(eq(sessions.id, next.id)).run();
    }

    const [reading] = tx
      .select({ startedOn: readings.startedOn })
      .from(readings)
      .where(eq(readings.id, input.readingId))
      .all();
    if (reading?.startedOn && input.day < reading.startedOn) {
      tx.update(readings)
        .set({ startedOn: input.day })
        .where(eq(readings.id, input.readingId))
        .run();
    }

    if (input.finished) {
      const days = [input.day, ...existing.map(sessionDay)].sort();
      tx.update(readings)
        .set({
          status: 'read',
          finishedOn: days[days.length - 1],
          finishedPrecision: null,
        })
        .where(eq(readings.id, input.readingId))
        .run();
    }
  });
}

export function deleteSession(db: Database, sessionId: number) {
  db.delete(sessions).where(eq(sessions.id, sessionId)).run();
}
