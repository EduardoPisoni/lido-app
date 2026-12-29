/**
 * Conteúdo dos arquivos CSV exportados em Ajustes.
 */
import { asc, eq, sql } from 'drizzle-orm';

import { toCsv } from '@/lib/csv';

import type { Database } from './client';
import { FORMAT_LABELS, LOCATION_OPTIONS, OWNERSHIP_OPTIONS, STATUS_OPTIONS } from './labels';
import { toLocalDateString } from './dates';
import { books, locations, notes, readings, sessions, type BookFormat } from './schema';

/** Quanto da data de término (AAAA-MM-DD) é conhecido. */
const FINISHED_LENGTH = { day: 10, month: 7, year: 4 };

export type CsvExport = { content: string; rowCount: number };

/** Uma linha por sessão de leitura, da mais antiga para a mais recente. */
export function exportSessions(db: Database): CsvExport {
  // Dia e hora locais de quem leu, como nas estatísticas.
  const localStart = sql`datetime(${sessions.startedAt}, ${sessions.utcOffsetMin} || ' minutes')`;
  const rows = db
    .select({
      day: sql<string>`date(${localStart})`,
      time: sql<string>`strftime('%H:%M', ${localStart})`,
      title: books.title,
      authors: books.authors,
      startPage: sessions.startPage,
      endPage: sessions.endPage,
      durationMin: sessions.durationMin,
      location: sessions.location,
      customLocation: locations.name,
    })
    .from(sessions)
    .innerJoin(readings, eq(readings.id, sessions.readingId))
    .innerJoin(books, eq(books.id, readings.bookId))
    .leftJoin(locations, eq(locations.id, sessions.locationId))
    .orderBy(asc(sessions.startedAt))
    .all();

  return {
    rowCount: rows.length,
    content: toCsv(
      [
        'Data',
        'Hora',
        'Livro',
        'Autores',
        'Página inicial',
        'Página final',
        'Páginas',
        'Minutos',
        'Onde',
      ],
      rows.map((r) => [
        r.day,
        r.time,
        r.title,
        r.authors.join(', '),
        r.startPage,
        r.endPage,
        r.endPage === null ? null : r.endPage - (r.startPage ?? 0),
        r.durationMin,
        r.customLocation ??
          LOCATION_OPTIONS.find((l) => l.value === r.location)?.label ??
          null,
      ]),
    ),
  };
}

/** Uma linha por leitura: um livro relido aparece uma vez para cada leitura. */
export function exportBooks(db: Database): CsvExport {
  const rows = db
    .select({
      title: books.title,
      authors: books.authors,
      isbn: books.isbn,
      totalPages: books.totalPages,
      format: sql<BookFormat>`coalesce(${readings.format}, ${books.defaultFormat})`,
      status: readings.status,
      startedOn: readings.startedOn,
      finishedOn: readings.finishedOn,
      finishedPrecision: readings.finishedPrecision,
      rating: readings.rating,
      ownership: books.ownership,
    })
    .from(readings)
    .innerJoin(books, eq(books.id, readings.bookId))
    .orderBy(asc(readings.id))
    .all();

  return {
    rowCount: rows.length,
    content: toCsv(
      [
        'Livro',
        'Autores',
        'ISBN',
        'Total de páginas',
        'Formato',
        'Status',
        'Começou em',
        'Terminou em',
        'Nota',
        'Propriedade',
      ],
      rows.map((r) => [
        r.title,
        r.authors.join(', '),
        r.isbn,
        r.totalPages,
        FORMAT_LABELS[r.format],
        STATUS_OPTIONS.find((s) => s.value === r.status)?.label ?? r.status,
        r.startedOn,
        // Data aproximada sai só com o que se sabe: "2023-05" ou "2023".
        r.finishedOn?.slice(0, FINISHED_LENGTH[r.finishedPrecision ?? 'day']) ?? null,
        r.rating,
        OWNERSHIP_OPTIONS.find((o) => o.value === r.ownership)?.label ?? null,
      ]),
    ),
  };
}

/** Uma linha por anotação ou citação, da mais antiga para a mais recente. */
export function exportNotes(db: Database): CsvExport {
  const rows = db
    .select({
      createdAt: notes.createdAt,
      title: books.title,
      authors: books.authors,
      kind: notes.kind,
      page: notes.page,
      text: notes.text,
    })
    .from(notes)
    .innerJoin(books, eq(books.id, notes.bookId))
    .orderBy(asc(notes.createdAt), asc(notes.id))
    .all();

  return {
    rowCount: rows.length,
    content: toCsv(
      ['Data', 'Livro', 'Autores', 'Tipo', 'Página', 'Texto'],
      rows.map((r) => [
        toLocalDateString(new Date(r.createdAt)),
        r.title,
        r.authors.join(', '),
        r.kind === 'quote' ? 'Citação' : 'Anotação',
        r.page,
        r.text,
      ]),
    ),
  };
}
