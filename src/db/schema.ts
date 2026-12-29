/**
 * Modelo de dados do Lido (SQLite local, via Drizzle ORM).
 *
 * São seis tabelas:
 * - books:    o catálogo (um livro, com título, autores, total de páginas...).
 * - readings: uma passagem do usuário por um livro. Releitura = nova linha.
 * - sessions: cada vez que o usuário leu. É a fonte de quase todas as estatísticas.
 * - locations: locais de leitura criados pela pessoa.
 * - goals:    metas gerais de leitura, cada uma com um período.
 * - notes:    anotações e citações de um livro (valem para todas as leituras dele).
 *
 * Depois de mudar este arquivo, gere a migração com `npm run db:generate`.
 */
import { sql } from 'drizzle-orm';
import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const BOOK_FORMATS = ['physical', 'ebook', 'audiobook'] as const;
export type BookFormat = (typeof BOOK_FORMATS)[number];

export const BOOK_SOURCES = ['google', 'openlibrary', 'manual'] as const;
export type BookSource = (typeof BOOK_SOURCES)[number];

/** De quem é o livro. */
export const OWNERSHIPS = ['owned', 'borrowed', 'library', 'other'] as const;
export type Ownership = (typeof OWNERSHIPS)[number];

/** Cores de capa para livros sem imagem (ver `COVER_COLORS`, no tema). */
export const COVER_COLOR_KEYS = [
  'teal',
  'blue',
  'purple',
  'pink',
  'red',
  'orange',
  'yellow',
  'gray',
] as const;
export type CoverColor = (typeof COVER_COLOR_KEYS)[number];

export const READING_STATUSES = ['want_to_read', 'reading', 'read', 'abandoned'] as const;
export type ReadingStatus = (typeof READING_STATUSES)[number];

export const NOTE_KINDS = ['note', 'quote'] as const;
export type NoteKind = (typeof NOTE_KINDS)[number];

export const SESSION_LOCATIONS = ['home', 'commute', 'work', 'other'] as const;
export type SessionLocation = (typeof SESSION_LOCATIONS)[number];

/** Datas de que a pessoa só lembra o mês ou o ano. */
export const DATE_PRECISIONS = ['month', 'year'] as const;
export type DatePrecision = (typeof DATE_PRECISIONS)[number];

const createdAt = () =>
  text('created_at')
    .notNull()
    .default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`);

export const books = sqliteTable('books', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  title: text('title').notNull(),
  /** Lista de autores, guardada como JSON */
  authors: text('authors', { mode: 'json' }).$type<string[]>().notNull().default([]),
  isbn: text('isbn'),
  totalPages: integer('total_pages'),
  coverUrl: text('cover_url'),
  /** Lista de gêneros, guardada como JSON */
  genres: text('genres', { mode: 'json' }).$type<string[]>().notNull().default([]),
  defaultFormat: text('default_format', { enum: BOOK_FORMATS }).notNull().default('physical'),
  /** De onde vieram os dados: busca no Google Books, Open Library ou cadastro manual */
  source: text('source', { enum: BOOK_SOURCES }).notNull().default('manual'),
  externalId: text('external_id'),
  /** Sinopse. Nula: ainda não foi procurada. Vazia: foi procurada e não existe. */
  synopsis: text('synopsis'),
  /** De quem é o livro (opcional) */
  ownership: text('ownership', { enum: OWNERSHIPS }),
  /** Cor da capa quando não há imagem (opcional) */
  coverColor: text('cover_color', { enum: COVER_COLOR_KEYS }),
  createdAt: createdAt(),
});

export const readings = sqliteTable(
  'readings',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    bookId: integer('book_id')
      .notNull()
      .references(() => books.id, { onDelete: 'cascade' }),
    status: text('status', { enum: READING_STATUSES }).notNull().default('want_to_read'),
    /** Data em que começou (AAAA-MM-DD) */
    startedOn: text('started_on'),
    /** Data em que terminou (AAAA-MM-DD). Conta como "lido no ano" por esta data. */
    finishedOn: text('finished_on'),
    /**
     * Preenchida quando só se sabe o mês ou o ano do término: aí `finishedOn` guarda
     * o primeiro dia desse período. Nula se a data é exata (ou não existe).
     */
    finishedPrecision: text('finished_precision', { enum: DATE_PRECISIONS }),
    /** Nota de 1 a 5 */
    rating: integer('rating'),
    format: text('format', { enum: BOOK_FORMATS }),
    /**
     * Página em que a pessoa já estava ao cadastrar o livro. O que foi lido antes
     * não conta nas estatísticas. Nula se não foi informada.
     */
    initialPage: integer('initial_page'),
    /** Meta desta leitura: páginas por dia (opcional) */
    goalPagesPerDay: integer('goal_pages_per_day'),
    /** Meta desta leitura: em quantos dias ler, contando o dia em que começou (opcional) */
    goalDays: integer('goal_days'),
    /** Meta desta leitura: ler até este dia (AAAA-MM-DD), incluído. Nunca junto com `goalDays`. */
    goalUntil: text('goal_until'),
    createdAt: createdAt(),
  },
  (t) => [
    index('readings_book_idx').on(t.bookId),
    index('readings_status_finished_idx').on(t.status, t.finishedOn),
  ],
);

/** Locais de leitura criados pela pessoa ("Na piscina"). Os fixos são `SESSION_LOCATIONS`. */
export const locations = sqliteTable('locations', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  createdAt: createdAt(),
});

export const sessions = sqliteTable(
  'sessions',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    readingId: integer('reading_id')
      .notNull()
      .references(() => readings.id, { onDelete: 'cascade' }),
    /** Início da sessão em UTC, formato ISO (ex.: 2026-11-30T22:15:00.000Z) */
    startedAt: text('started_at').notNull(),
    /** Fuso horário do aparelho no momento (ex.: America/Sao_Paulo) */
    timeZone: text('time_zone').notNull(),
    /**
     * Diferença do fuso para UTC em minutos (ex.: -180 para Brasília).
     * Usada nas consultas para que uma leitura às 23h não caia no dia seguinte.
     */
    utcOffsetMin: integer('utc_offset_min').notNull(),
    /** Página onde começou (calculada a partir da sessão anterior). Nula em audiobooks. */
    startPage: integer('start_page'),
    /** Página onde parou. Obrigatória no app, exceto em audiobooks. */
    endPage: integer('end_page'),
    /** Duração em minutos. Opcional. */
    durationMin: integer('duration_min'),
    /** Onde leu, se foi num dos locais fixos */
    location: text('location', { enum: SESSION_LOCATIONS }),
    /** Onde leu, se foi num local criado pela pessoa. Nunca junto com `location`. */
    locationId: integer('location_id').references(() => locations.id, { onDelete: 'set null' }),
    createdAt: createdAt(),
  },
  (t) => [
    index('sessions_started_at_idx').on(t.startedAt),
    index('sessions_reading_idx').on(t.readingId),
  ],
);

export const goals = sqliteTable('goals', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  /** Primeiro dia da meta (AAAA-MM-DD) */
  startsOn: text('starts_on').notNull(),
  /** Último dia, incluído. Depois dele, a meta fica guardada como histórico. */
  endsOn: text('ends_on').notNull(),
  /** Nome dado pela pessoa. Nulo: vale o automático (ver `goalTitle`). */
  title: text('title'),
  booksTarget: integer('books_target').notNull(),
  pagesTarget: integer('pages_target'),
});

export const notes = sqliteTable(
  'notes',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    bookId: integer('book_id')
      .notNull()
      .references(() => books.id, { onDelete: 'cascade' }),
    kind: text('kind', { enum: NOTE_KINDS }).notNull().default('note'),
    text: text('text').notNull(),
    /** Página de onde veio (opcional) */
    page: integer('page'),
    createdAt: createdAt(),
  },
  (t) => [index('notes_book_idx').on(t.bookId)],
);

export type Book = typeof books.$inferSelect;
export type NewBook = typeof books.$inferInsert;
export type Reading = typeof readings.$inferSelect;
export type NewReading = typeof readings.$inferInsert;
export type Session = typeof sessions.$inferSelect;
export type NewSession = typeof sessions.$inferInsert;
export type Goal = typeof goals.$inferSelect;
export type Note = typeof notes.$inferSelect;
