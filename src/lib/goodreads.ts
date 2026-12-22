/**
 * Leitura do CSV que o Goodreads exporta (My Books > Import and export >
 * Export Library). O arquivo não tem formato documentado; estas são as
 * colunas que ele traz desde sempre.
 *
 * O que o arquivo não tem e por isso fica de fora: sessões de leitura, data de
 * início, capa e releituras antigas (só vem a data da última leitura).
 */
import type { BookFormat, ReadingStatus } from '@/db/schema';

import { parseIsbn } from './book-search';
import { parseCsv } from './csv';

export type ImportedBook = {
  title: string;
  authors: string[];
  isbn: string | null;
  totalPages: number | null;
  format: BookFormat;
  status: ReadingStatus;
  /** AAAA-MM-DD, só em lidos e abandonados */
  finishedOn: string | null;
  /** 1 a 5 */
  rating: number | null;
};

export type ParsedImport = {
  books: ImportedBook[];
  /** Linhas sem título, que não dá para importar */
  invalidRows: number;
};

/** Erro com mensagem pronta para mostrar a quem usa o app. */
export class ImportError extends Error {}

const REQUIRED = ['Title', 'Author', 'Exclusive Shelf'] as const;

/** Estantes que pessoas costumam criar para livros abandonados. */
const ABANDONED_SHELF =
  /^(dnf|did-not-finish|didnt-finish|abandon\w*|abandonad\w*|desisti\w*|nao-terminei|não-terminei)$/i;

export function parseGoodreadsCsv(content: string): ParsedImport {
  const [header, ...rows] = parseCsv(content);
  const names = (header ?? []).map((h) => h.trim());
  if (!REQUIRED.every((name) => names.includes(name))) {
    throw new ImportError(
      'Este arquivo não é uma exportação do Goodreads. Use o arquivo baixado em "Export Library".',
    );
  }
  const index = new Map(names.map((name, i) => [name, i]));
  const get = (row: string[], name: string) => (row[index.get(name) ?? -1] ?? '').trim();

  const books: ImportedBook[] = [];
  let invalidRows = 0;
  for (const row of rows) {
    const title = withoutSeries(get(row, 'Title'));
    if (!title) {
      invalidRows++;
      continue;
    }
    const status = toStatus(get(row, 'Exclusive Shelf'));
    const rating = Number(get(row, 'My Rating'));
    books.push({
      title,
      authors: [get(row, 'Author'), ...splitAuthors(get(row, 'Additional Authors'))].filter(
        Boolean,
      ),
      isbn: cleanIsbn(get(row, 'ISBN13')) ?? cleanIsbn(get(row, 'ISBN')),
      totalPages: positiveInt(get(row, 'Number of Pages')),
      format: toFormat(get(row, 'Binding')),
      status,
      finishedOn:
        status === 'read' || status === 'abandoned' ? toIsoDate(get(row, 'Date Read')) : null,
      rating: Number.isInteger(rating) && rating >= 1 && rating <= 5 ? rating : null,
    });
  }
  return { books, invalidRows };
}

/** O Goodreads põe a série no fim do título: "Duna (Duna, #1)" vira "Duna". */
function withoutSeries(title: string): string {
  const stripped = title.replace(/\s*\([^()]*#[^()]*\)\s*$/, '').trim();
  // Um título que é só a série fica como veio.
  return stripped || title;
}

function toStatus(shelf: string): ReadingStatus {
  if (shelf === 'read') return 'read';
  if (shelf === 'currently-reading') return 'reading';
  if (ABANDONED_SHELF.test(shelf)) return 'abandoned';
  // "to-read" e qualquer outra estante exclusiva criada pela pessoa
  return 'want_to_read';
}

function toFormat(binding: string): BookFormat {
  const b = binding.toLowerCase();
  if (/audio|audible|mp3/.test(b)) return 'audiobook';
  if (/kindle|ebook|e-book|nook|kobo|digital/.test(b)) return 'ebook';
  return 'physical';
}

/** O Goodreads escreve o ISBN como ="9788535914849" para a planilha não estragar o número. */
function cleanIsbn(value: string): string | null {
  return parseIsbn(value.replace(/^="?|"$/g, ''));
}

function splitAuthors(value: string): string[] {
  return value
    .split(',')
    .map((a) => a.trim())
    .filter(Boolean);
}

function positiveInt(value: string): number | null {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : null;
}

/** "2023/05/14" vira "2023-05-14". Datas impossíveis viram null. */
function toIsoDate(value: string): string | null {
  const match = /^(\d{4})[/-](\d{1,2})[/-](\d{1,2})$/.exec(value);
  if (!match) return null;
  const [, y, m, d] = match.map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  if (date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) return null;
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}
