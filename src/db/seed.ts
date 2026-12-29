/**
 * Dados de exemplo: cerca de um ano de sessões fictícias, para desenhar e
 * testar as telas de estatística antes de existir uso real.
 *
 * Os números são gerados com uma semente fixa, então o resultado é sempre o
 * mesmo para a mesma data de hoje.
 */
import { count, sql } from 'drizzle-orm';

import { monthsPeriod, yearPeriod } from '@/lib/goal-period';

import type { Database } from './client';
import { currentTimeZone, toLocalDateString, utcOffsetMinutes } from './dates';
import {
  books,
  goals,
  locations,
  notes,
  readings,
  sessions,
  type BookFormat,
  type NewSession,
  type SessionLocation,
} from './schema';

type SampleBook = {
  title: string;
  authors: string[];
  totalPages: number | null;
  genres: string[];
  format?: BookFormat;
  /** Abandonar depois de ler esta quantidade de páginas */
  abandonAt?: number;
};

const SAMPLE_BOOKS: SampleBook[] = [
  { title: 'Dom Casmurro', authors: ['Machado de Assis'], totalPages: 256, genres: ['Romance', 'Clássico'] },
  { title: 'Vidas Secas', authors: ['Graciliano Ramos'], totalPages: 176, genres: ['Romance', 'Clássico'] },
  { title: 'Sapiens', authors: ['Yuval Noah Harari'], totalPages: 464, genres: ['História', 'Não ficção'], format: 'ebook' },
  { title: 'A Hora da Estrela', authors: ['Clarice Lispector'], totalPages: 88, genres: ['Romance'] },
  { title: 'Grande Sertão: Veredas', authors: ['João Guimarães Rosa'], totalPages: 624, genres: ['Romance', 'Clássico'], abandonAt: 130 },
  { title: 'Torto Arado', authors: ['Itamar Vieira Junior'], totalPages: 264, genres: ['Romance'] },
  { title: 'O Hobbit', authors: ['J.R.R. Tolkien'], totalPages: null, genres: ['Fantasia'], format: 'audiobook' },
  { title: 'Ensaio sobre a Cegueira', authors: ['José Saramago'], totalPages: 312, genres: ['Romance'] },
  { title: 'Quarto de Despejo', authors: ['Carolina Maria de Jesus'], totalPages: 200, genres: ['Diário', 'Não ficção'] },
  { title: '1984', authors: ['George Orwell'], totalPages: 416, genres: ['Ficção científica', 'Clássico'], format: 'ebook' },
  { title: 'O Alienista', authors: ['Machado de Assis'], totalPages: 96, genres: ['Novela', 'Clássico'] },
  { title: 'Capitães da Areia', authors: ['Jorge Amado'], totalPages: 280, genres: ['Romance'] },
  { title: 'Cem Anos de Solidão', authors: ['Gabriel García Márquez'], totalPages: 448, genres: ['Romance'] },
  { title: 'Memórias Póstumas de Brás Cubas', authors: ['Machado de Assis'], totalPages: 208, genres: ['Romance', 'Clássico'] },
  { title: 'O Cortiço', authors: ['Aluísio Azevedo'], totalPages: 304, genres: ['Romance', 'Clássico'] },
  { title: 'Ideias para Adiar o Fim do Mundo', authors: ['Ailton Krenak'], totalPages: 88, genres: ['Ensaio', 'Não ficção'] },
  { title: 'O Pequeno Príncipe', authors: ['Antoine de Saint-Exupéry'], totalPages: 96, genres: ['Infantojuvenil', 'Clássico'] },
  { title: 'Orgulho e Preconceito', authors: ['Jane Austen'], totalPages: 424, genres: ['Romance', 'Clássico'] },
  { title: 'O Primo Basílio', authors: ['Eça de Queirós'], totalPages: 432, genres: ['Romance', 'Clássico'] },
  { title: 'Fahrenheit 451', authors: ['Ray Bradbury'], totalPages: 216, genres: ['Ficção científica'] },
];

/** Minutos de audiobook para "terminar" o livro de exemplo em áudio. */
const AUDIOBOOK_MINUTES = 660;

/** Chance de ler em cada dia da semana (domingo = 0). Fim de semana lê mais. */
const READ_CHANCE_BY_WEEKDAY = [0.75, 0.45, 0.5, 0.45, 0.55, 0.35, 0.7];

const LOCATIONS: SessionLocation[] = ['home', 'home', 'home', 'commute', 'work', 'other'];

/** Gerador de números aleatórios com semente (sempre o mesmo resultado). */
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hasAnyData(db: Database): boolean {
  const [row] = db.select({ n: count() }).from(books).all();
  return (row?.n ?? 0) > 0;
}

/** Apaga todos os dados (livros, leituras, sessões, anotações e metas). */
export function clearAllData(db: Database) {
  db.transaction(deleteAllRows);
}

export type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0];

/** Apaga todas as linhas dentro de uma transação já aberta (usado também ao restaurar backup). */
export function deleteAllRows(tx: Transaction) {
  tx.delete(notes).run();
  tx.delete(sessions).run();
  tx.delete(locations).run();
  tx.delete(readings).run();
  tx.delete(goals).run();
  tx.delete(books).run();
  // Reinicia os contadores de id
  tx.run(sql`DELETE FROM sqlite_sequence`);
}

/** Cria os dados de exemplo terminando hoje. */
export function seedSampleData(db: Database, today = new Date()) {
  const rand = mulberry32(20261130);
  const randInt = (min: number, max: number) => Math.floor(rand() * (max - min + 1)) + min;
  const timeZone = currentTimeZone();

  db.transaction((tx) => {
    const insertedBooks = tx
      .insert(books)
      .values(
        SAMPLE_BOOKS.map((b) => ({
          title: b.title,
          authors: b.authors,
          totalPages: b.totalPages,
          genres: b.genres,
          defaultFormat: b.format ?? 'physical',
          source: 'manual' as const,
        })),
      )
      .returning({ id: books.id })
      .all();

    let bookIndex = 0;
    let current: {
      readingId: number;
      sample: SampleBook;
      page: number;
      minutes: number;
    } | null = null;

    const startReading = (day: Date) => {
      if (bookIndex >= SAMPLE_BOOKS.length) return null;
      const sample = SAMPLE_BOOKS[bookIndex];
      const [reading] = tx
        .insert(readings)
        .values({
          bookId: insertedBooks[bookIndex].id,
          status: 'reading',
          startedOn: toLocalDateString(day),
          format: sample.format ?? 'physical',
        })
        .returning({ id: readings.id })
        .all();
      bookIndex += 1;
      return { readingId: reading.id, sample, page: 0, minutes: 0 };
    };

    const finishReading = (
      readingId: number,
      status: 'read' | 'abandoned',
      day: Date,
    ) => {
      tx.update(readings)
        .set({
          status,
          finishedOn: toLocalDateString(day),
          rating: status === 'read' ? randInt(3, 5) : null,
        })
        .where(sql`${readings.id} = ${readingId}`)
        .run();
    };

    const newSessions: NewSession[] = [];
    // Para o "lido no ano" do ano anterior também ter algum valor, começa 365 dias atrás.
    const start = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 364);

    for (let i = 0; i < 365; i++) {
      const day = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
      if (!current) current = startReading(day);
      if (!current) break;

      // Os últimos dias sempre têm leitura, para a sequência atual aparecer na tela Hoje.
      const lastDays = i >= 365 - 5;
      if (!lastDays && rand() > READ_CHANCE_BY_WEEKDAY[day.getDay()]) continue;

      const weekend = day.getDay() === 0 || day.getDay() === 6;
      // Fim de semana: tarde. Dias úteis: manhã no transporte ou noite (às vezes perto da meia-noite).
      const hour = weekend ? randInt(10, 17) : rand() < 0.25 ? 7 : randInt(20, 23);
      const minute = randInt(0, 59);
      const startedAt = new Date(day.getFullYear(), day.getMonth(), day.getDate(), hour, minute);
      const isAudio = current.sample.format === 'audiobook';
      const location: SessionLocation = hour === 7 ? 'commute' : LOCATIONS[randInt(0, LOCATIONS.length - 1)];

      if (isAudio) {
        const minutes = randInt(20, 60);
        current.minutes += minutes;
        newSessions.push({
          readingId: current.readingId,
          startedAt: startedAt.toISOString(),
          timeZone,
          utcOffsetMin: utcOffsetMinutes(startedAt),
          startPage: null,
          endPage: null,
          durationMin: minutes,
          location,
        });
        if (current.minutes >= AUDIOBOOK_MINUTES) {
          finishReading(current.readingId, 'read', day);
          current = null;
        }
        continue;
      }

      const total = current.sample.totalPages ?? 300;
      const pages = weekend ? randInt(15, 40) : randInt(5, 22);
      const startPage = current.page;
      const endPage = Math.min(total, startPage + pages);
      const realPages = endPage - startPage;
      // Minutos são opcionais: cerca de 1 em cada 4 sessões fica sem duração.
      const durationMin = rand() < 0.75 ? Math.round(realPages * (1.4 + rand() * 0.8)) : null;

      newSessions.push({
        readingId: current.readingId,
        startedAt: startedAt.toISOString(),
        timeZone,
        utcOffsetMin: utcOffsetMinutes(startedAt),
        startPage,
        endPage,
        durationMin,
        location,
      });
      current.page = endPage;

      if (current.sample.abandonAt && endPage >= current.sample.abandonAt) {
        finishReading(current.readingId, 'abandoned', day);
        current = null;
      } else if (endPage >= total) {
        finishReading(current.readingId, 'read', day);
        current = null;
      }
    }

    // Insere em blocos para não passar do limite de parâmetros do SQLite.
    for (let i = 0; i < newSessions.length; i += 50) {
      tx.insert(sessions).values(newSessions.slice(i, i + 50)).run();
    }

    // Livros que sobraram vão para "quero ler".
    for (; bookIndex < SAMPLE_BOOKS.length; bookIndex++) {
      tx.insert(readings)
        .values({ bookId: insertedBooks[bookIndex].id, status: 'want_to_read' })
        .run();
    }

    const year = today.getFullYear();
    tx.insert(goals)
      .values([
        { ...yearPeriod(year - 1), booksTarget: 12 },
        { ...yearPeriod(year), booksTarget: 15, pagesTarget: 4000 },
        // Uma segunda meta em andamento, de três meses, desde o começo do mês.
        {
          ...monthsPeriod(`${toLocalDateString(today).slice(0, 7)}-01`, 3),
          title: 'Três meses de leitura',
          booksTarget: 4,
        },
      ])
      .run();
  });
}
