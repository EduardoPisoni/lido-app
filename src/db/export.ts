/**
 * Conteúdo dos arquivos CSV exportados em Ajustes.
 */
import { asc, eq, sql } from 'drizzle-orm';

import { toCsv } from '@/lib/csv';

import type { Database } from './client';
import { FORMAT_LABELS, STATUS_OPTIONS } from './labels';
import { books, readings, sessions, type BookFormat } from './schema';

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
    })
    .from(sessions)
    .innerJoin(readings, eq(readings.id, sessions.readingId))
    .innerJoin(books, eq(books.id, readings.bookId))
    .orderBy(asc(sessions.startedAt))
    .all();

  return {
    rowCount: rows.length,
    content: toCsv(
      ['Data', 'Hora', 'Livro', 'Autores', 'Página inicial', 'Página final', 'Páginas', 'Minutos'],
      rows.map((r) => [
        r.day,
        r.time,
        r.title,
        r.authors.join(', '),
        r.startPage,
        r.endPage,
        r.endPage === null ? null : r.endPage - (r.startPage ?? 0),
        r.durationMin,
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
      rating: readings.rating,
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
      ],
      rows.map((r) => [
        r.title,
        r.authors.join(', '),
        r.isbn,
        r.totalPages,
        FORMAT_LABELS[r.format],
        STATUS_OPTIONS.find((s) => s.value === r.status)?.label ?? r.status,
        r.startedOn,
        r.finishedOn,
        r.rating,
      ]),
    ),
  };
}
