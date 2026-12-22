/**
 * Importação de livros vindos de outro app (por enquanto, do Goodreads).
 *
 * Cada livro importado vira um livro e uma leitura, sem sessões. Livros que já
 * estão na estante (mesmo ISBN, ou mesmo título e autor) são ignorados, para
 * importar o mesmo arquivo duas vezes não duplicar nada.
 */
import type { ImportedBook } from '@/lib/goodreads';

import type { Database } from './client';
import { books, readings } from './schema';

export type ImportPlan = {
  /** Livros novos, que serão gravados */
  toAdd: ImportedBook[];
  /** Livros que já estão na estante, ou repetidos no arquivo */
  duplicates: number;
};

/** Separa os livros novos dos que já existem, sem gravar nada. */
export function planImport(db: Database, incoming: ImportedBook[]): ImportPlan {
  const seen = new Set<string>();
  for (const book of db
    .select({ title: books.title, authors: books.authors, isbn: books.isbn })
    .from(books)
    .all()) {
    for (const key of bookKeys(book)) seen.add(key);
  }

  const toAdd: ImportedBook[] = [];
  let duplicates = 0;
  for (const book of incoming) {
    const keys = bookKeys(book);
    if (keys.some((key) => seen.has(key))) {
      duplicates++;
      continue;
    }
    for (const key of keys) seen.add(key);
    toAdd.push(book);
  }
  return { toAdd, duplicates };
}

/** Grava os livros numa transação só: se algo falhar, nada é importado. */
export function importBooks(db: Database, toAdd: ImportedBook[]) {
  db.transaction((tx) => {
    for (const book of toAdd) {
      const [{ id }] = tx
        .insert(books)
        .values({
          title: book.title,
          authors: book.authors,
          isbn: book.isbn,
          totalPages: book.totalPages,
          defaultFormat: book.format,
          coverUrl: book.isbn ? openLibraryCover(book.isbn) : null,
          source: 'manual',
        })
        .returning({ id: books.id })
        .all();
      tx.insert(readings)
        .values({
          bookId: id,
          status: book.status,
          finishedOn: book.finishedOn,
          rating: book.rating,
          format: book.format,
        })
        .run();
    }
  });
}

/**
 * Capa pela Open Library a partir do ISBN. Com `default=false`, um livro sem
 * capa dá erro em vez de imagem em branco, e o app mostra o ícone no lugar.
 */
function openLibraryCover(isbn: string) {
  return `https://covers.openlibrary.org/b/isbn/${isbn}-M.jpg?default=false`;
}

/** Chaves para reconhecer o mesmo livro: ISBN (sempre em 13 dígitos) e título + primeiro autor. */
function bookKeys(book: { title: string; authors: string[]; isbn: string | null }): string[] {
  const keys = [`t:${normalize(book.title)}|${normalize(book.authors[0] ?? '')}`];
  const isbn = book.isbn ? toIsbn13(book.isbn) : null;
  if (isbn) keys.push(`i:${isbn}`);
  return keys;
}

/** Sem acentos, caixa, pontuação e o "(Série, #1)" que o Goodreads põe no título. */
function normalize(text: string) {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s*\([^)]*#[^)]*\)\s*$/, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function toIsbn13(isbn: string): string | null {
  const compact = isbn.replace(/[\s-]/g, '').toUpperCase();
  if (/^\d{13}$/.test(compact)) return compact;
  if (!/^\d{9}[\dX]$/.test(compact)) return null;
  const base = `978${compact.slice(0, 9)}`;
  const sum = [...base].reduce((acc, d, i) => acc + Number(d) * (i % 2 === 0 ? 1 : 3), 0);
  return base + ((10 - (sum % 10)) % 10);
}
