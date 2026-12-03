/**
 * Busca de livros em serviços públicos: Google Books primeiro e Open Library
 * como reserva (quando o Google falha, estoura o limite ou não acha nada).
 *
 * Opcional: defina EXPO_PUBLIC_GOOGLE_BOOKS_API_KEY para usar uma chave
 * própria do Google Books. Sem chave a busca funciona, mas o Google limita o
 * número de consultas por IP.
 */
import type { BookSource } from '@/db/schema';

export type BookSearchResult = {
  /** Identificador único na lista (fonte + id externo) */
  key: string;
  source: Exclude<BookSource, 'manual'>;
  externalId: string;
  title: string;
  authors: string[];
  isbn: string | null;
  totalPages: number | null;
  coverUrl: string | null;
  genres: string[];
  year: string | null;
};

export type BookSearchResponse = {
  results: BookSearchResult[];
  /** Serviço que respondeu. Nulo quando nenhum dos dois respondeu. */
  source: BookSearchResult['source'] | null;
};

const MAX_RESULTS = 20;
const TIMEOUT_MS = 10_000;

/** Remove hífens e espaços. Devolve o ISBN se o texto for um ISBN-10 ou ISBN-13. */
export function parseIsbn(query: string): string | null {
  const clean = query.replace(/[\s-]/g, '').toUpperCase();
  if (/^\d{13}$/.test(clean) || /^\d{9}[\dX]$/.test(clean)) return clean;
  return null;
}

export async function searchBooks(query: string, signal?: AbortSignal): Promise<BookSearchResponse> {
  const trimmed = query.trim();
  if (!trimmed) return { results: [], source: null };
  const isbn = parseIsbn(trimmed);

  let googleFailed = false;
  try {
    const results = await searchGoogle(trimmed, isbn, signal);
    if (results.length > 0) return { results, source: 'google' };
  } catch (e) {
    if (signal?.aborted) throw e;
    googleFailed = true;
  }

  try {
    const results = await searchOpenLibrary(trimmed, isbn, signal);
    return { results, source: 'openlibrary' };
  } catch (e) {
    if (signal?.aborted || googleFailed) throw e;
    // O Google respondeu (sem resultados) e a Open Library falhou: lista vazia.
    return { results: [], source: 'google' };
  }
}

async function fetchJson(url: string, signal?: AbortSignal): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  const onAbort = () => controller.abort();
  signal?.addEventListener('abort', onAbort);
  try {
    const res = await fetch(url, { signal: controller.signal, headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }
}

// ---------- Google Books ----------

type GoogleVolume = {
  id: string;
  volumeInfo?: {
    title?: string;
    subtitle?: string;
    authors?: string[];
    publishedDate?: string;
    pageCount?: number;
    categories?: string[];
    industryIdentifiers?: { type: string; identifier: string }[];
    imageLinks?: { thumbnail?: string; smallThumbnail?: string };
  };
};

async function searchGoogle(query: string, isbn: string | null, signal?: AbortSignal) {
  const params = new URLSearchParams({
    q: isbn ? `isbn:${isbn}` : query,
    maxResults: String(MAX_RESULTS),
    printType: 'books',
  });
  const key = process.env.EXPO_PUBLIC_GOOGLE_BOOKS_API_KEY;
  if (key) params.set('key', key);

  const data = (await fetchJson(
    `https://www.googleapis.com/books/v1/volumes?${params.toString()}`,
    signal,
  )) as { items?: GoogleVolume[] };

  return (data.items ?? []).flatMap((item): BookSearchResult[] => {
    const info = item.volumeInfo;
    if (!info?.title) return [];
    const ids = info.industryIdentifiers ?? [];
    const isbn13 = ids.find((i) => i.type === 'ISBN_13')?.identifier;
    const isbn10 = ids.find((i) => i.type === 'ISBN_10')?.identifier;
    const cover = info.imageLinks?.thumbnail ?? info.imageLinks?.smallThumbnail;
    return [
      {
        key: `google:${item.id}`,
        source: 'google',
        externalId: item.id,
        title: info.subtitle ? `${info.title}: ${info.subtitle}` : info.title,
        authors: info.authors ?? [],
        isbn: isbn13 ?? isbn10 ?? null,
        totalPages: info.pageCount && info.pageCount > 0 ? info.pageCount : null,
        // O Google devolve capas em http; o iOS bloqueia http por padrão.
        coverUrl: cover ? cover.replace(/^http:/, 'https:') : null,
        genres: splitGoogleCategories(info.categories),
        year: info.publishedDate?.slice(0, 4) ?? null,
      },
    ];
  });
}

/** "Fiction / Romance / General" vira ["Fiction", "Romance"]. */
function splitGoogleCategories(categories: string[] | undefined): string[] {
  const out = new Set<string>();
  for (const c of categories ?? []) {
    for (const part of c.split('/')) {
      const p = part.trim();
      if (p && p !== 'General') out.add(p);
    }
  }
  return [...out].slice(0, 3);
}

// ---------- Open Library ----------

type OpenLibraryDoc = {
  key: string;
  title?: string;
  author_name?: string[];
  isbn?: string[];
  number_of_pages_median?: number;
  cover_i?: number;
  subject?: string[];
  first_publish_year?: number;
};

async function searchOpenLibrary(query: string, isbn: string | null, signal?: AbortSignal) {
  const params = new URLSearchParams({
    q: isbn ? `isbn:${isbn}` : query,
    limit: String(MAX_RESULTS),
    fields: 'key,title,author_name,isbn,number_of_pages_median,cover_i,subject,first_publish_year',
  });
  const data = (await fetchJson(
    `https://openlibrary.org/search.json?${params.toString()}`,
    signal,
  )) as { docs?: OpenLibraryDoc[] };

  return (data.docs ?? []).flatMap((doc): BookSearchResult[] => {
    if (!doc.title) return [];
    const docIsbn = isbn ?? doc.isbn?.find((i) => i.length === 13) ?? doc.isbn?.[0] ?? null;
    return [
      {
        key: `openlibrary:${doc.key}`,
        source: 'openlibrary',
        externalId: doc.key,
        title: doc.title,
        authors: doc.author_name ?? [],
        isbn: docIsbn,
        totalPages: doc.number_of_pages_median ?? null,
        coverUrl: doc.cover_i ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-M.jpg` : null,
        genres: (doc.subject ?? []).slice(0, 3),
        year: doc.first_publish_year ? String(doc.first_publish_year) : null,
      },
    ];
  });
}
