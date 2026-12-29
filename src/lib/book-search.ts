/**
 * Busca de livros na internet.
 *
 * Usa o Google Books quando há uma chave em EXPO_PUBLIC_GOOGLE_BOOKS_API_KEY
 * (ele não aceita mais buscas sem chave). Sem chave, ou se o Google falhar ou não
 * achar nada, usa a Open Library, que é aberta.
 */
import { languageCode } from './languages';
import { cleanSynopsis } from './synopsis';

export type CatalogBook = {
  source: 'google' | 'openlibrary';
  externalId: string;
  title: string;
  subtitle: string | null;
  /** Título da obra, se a edição tiver outro (uma tradução). Só na Open Library. */
  originalTitle: string | null;
  authors: string[];
  totalPages: number | null;
  isbn: string | null;
  coverUrl: string | null;
  genres: string[];
  publisher: string | null;
  year: string | null;
  synopsis: string | null;
  /** Idioma, com duas letras ("pt") */
  language: string | null;
  /** Obra a que a edição pertence. Só na Open Library; o Google Books não agrupa. */
  workId: string | null;
  /** Quantas edições a obra tem; `null` se a fonte não diz */
  editionCount: number | null;
};

export type SearchResult = { source: CatalogBook['source']; books: CatalogBook[] };

const MAX_RESULTS = 20;
/** O máximo que o Google Books aceita por busca. */
const MAX_GOOGLE_EDITIONS = 40;
/** Só livros muito famosos passam de algumas centenas. */
const MAX_OPEN_LIBRARY_EDITIONS = 500;
const TIMEOUT_MS = 12_000;

export async function searchBooks(
  query: string,
  signal: AbortSignal,
  googleKey = process.env.EXPO_PUBLIC_GOOGLE_BOOKS_API_KEY,
): Promise<SearchResult> {
  const term = toSearchTerm(query);
  if (googleKey) {
    try {
      const books = await searchGoogle(term, googleKey, signal);
      if (books.length > 0) return { source: 'google', books };
    } catch (error) {
      // Busca cancelada não deve cair na reserva.
      if (signal.aborted) throw error;
    }
  }
  return { source: 'openlibrary', books: await searchOpenLibrary(term, signal) };
}

/** Devolve o ISBN, sem traços, se o texto for um ISBN de 10 ou 13 dígitos. */
export function parseIsbn(text: string): string | null {
  const compact = text.replace(/[\s-]/g, '').toUpperCase();
  return /^(\d{13}|\d{9}[\dX])$/.test(compact) ? compact : null;
}

/** Um ISBN vira busca exata. */
export function toSearchTerm(query: string): string {
  const isbn = parseIsbn(query);
  return isbn ? `isbn:${isbn}` : query.trim();
}

/** Todas as edições de um resultado da busca, com as em português primeiro. */
export async function fetchEditions(
  book: CatalogBook,
  signal: AbortSignal,
  googleKey = process.env.EXPO_PUBLIC_GOOGLE_BOOKS_API_KEY,
): Promise<CatalogBook[]> {
  if (book.workId) return sortEditions(await fetchOpenLibraryEditions(book, book.workId, signal));
  if (book.source === 'google' && googleKey) {
    return sortEditions(await fetchGoogleEditions(book, googleKey, signal));
  }
  return [book];
}

/** Português, depois as com capa (mais fáceis de reconhecer), depois as mais novas. */
function sortEditions(editions: CatalogBook[]): CatalogBook[] {
  const rank = (e: CatalogBook) => (e.language === 'pt' ? 2 : 0) + (e.coverUrl ? 1 : 0);
  return [...editions].sort(
    (a, b) => rank(b) - rank(a) || Number(b.year ?? 0) - Number(a.year ?? 0),
  );
}

/** Texto sem acentos, maiúsculas e pontuação, para comparar títulos e nomes. */
const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();

/** O que identifica um livro da estante nas fontes. */
export type BookRef = {
  source: CatalogBook['source'] | 'manual';
  externalId: string | null;
  isbn: string | null;
};

/**
 * Procura a sinopse de um livro já cadastrado, pelo id na fonte ou pelo ISBN.
 * Devolve `null` se nenhuma fonte tiver. Lança erro se não deu para consultar
 * (sem internet, por exemplo), para quem chama poder tentar de novo depois.
 */
export async function fetchSynopsis(
  book: BookRef,
  signal: AbortSignal,
  googleKey = process.env.EXPO_PUBLIC_GOOGLE_BOOKS_API_KEY,
): Promise<string | null> {
  let failure: unknown = null;
  if (googleKey) {
    try {
      const synopsis = await fetchGoogleSynopsis(book, googleKey, signal);
      if (synopsis) return synopsis;
    } catch (error) {
      if (signal.aborted) throw error;
      failure = error;
    }
  }
  const synopsis = await fetchOpenLibrarySynopsis(book, signal);
  // Se o Google falhou, não dá para afirmar que a sinopse não existe.
  if (!synopsis && failure) throw failure;
  return synopsis;
}

class HttpError extends Error {
  constructor(readonly status: number) {
    super(`A busca respondeu com erro ${status}`);
  }
}

/** Como `getJson`, mas devolve `null` se o endereço não existir (404). */
async function getJsonOrNull(url: string, signal: AbortSignal): Promise<unknown> {
  try {
    return await getJson(url, signal);
  } catch (error) {
    if (error instanceof HttpError && error.status === 404) return null;
    throw error;
  }
}

async function getJson(url: string, signal: AbortSignal): Promise<unknown> {
  const controller = new AbortController();
  const abort = () => controller.abort();
  if (signal.aborted) abort();
  signal.addEventListener('abort', abort);
  const timeout = setTimeout(abort, TIMEOUT_MS);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) throw new HttpError(response.status);
    return await response.json();
  } finally {
    clearTimeout(timeout);
    signal.removeEventListener('abort', abort);
  }
}

const positiveOrNull = (n: number | undefined) => (n && n > 0 ? n : null);

const findYear = (date: string | undefined) => /\d{4}/.exec(date ?? '')?.[0] ?? null;

// ---------- Google Books ----------

type GoogleVolume = {
  id: string;
  volumeInfo?: {
    title?: string;
    subtitle?: string;
    authors?: string[];
    description?: string;
    language?: string;
    publisher?: string;
    publishedDate?: string;
    pageCount?: number;
    categories?: string[];
    imageLinks?: { thumbnail?: string };
    industryIdentifiers?: { type: string; identifier: string }[];
  };
};

async function searchGoogle(
  term: string,
  key: string,
  signal: AbortSignal,
  maxResults = MAX_RESULTS,
) {
  const params = new URLSearchParams({
    q: term,
    printType: 'books',
    maxResults: String(maxResults),
    key,
  });
  const data = (await getJson(
    `https://www.googleapis.com/books/v1/volumes?${params}`,
    signal,
  )) as { items?: GoogleVolume[] };
  return (data.items ?? []).flatMap(fromGoogle);
}

function fromGoogle({ id, volumeInfo: info }: GoogleVolume): CatalogBook[] {
  if (!info?.title) return [];
  const ids = info.industryIdentifiers ?? [];
  const isbn = ids.find((i) => i.type === 'ISBN_13') ?? ids.find((i) => i.type === 'ISBN_10');
  return [
    {
      source: 'google',
      externalId: id,
      title: info.title,
      subtitle: info.subtitle ?? null,
      originalTitle: null,
      authors: info.authors ?? [],
      totalPages: positiveOrNull(info.pageCount),
      isbn: isbn?.identifier ?? null,
      // Vem como http, que o Android e o iOS bloqueiam, e com um efeito de página dobrada.
      coverUrl:
        info.imageLinks?.thumbnail?.replace(/^http:/, 'https:').replace('&edge=curl', '') ?? null,
      genres: splitGoogleCategories(info.categories),
      publisher: info.publisher ?? null,
      year: findYear(info.publishedDate),
      synopsis: cleanSynopsis(info.description),
      language: languageCode(info.language),
      workId: null,
      editionCount: null,
    },
  ];
}

/**
 * O Google Books não liga as edições de uma obra, então procura pelo mesmo
 * título e autor. Traduções com outro título ficam de fora.
 */
async function fetchGoogleEditions(book: CatalogBook, key: string, signal: AbortSignal) {
  const quote = (text: string) => `"${text.replaceAll('"', ' ')}"`;
  const author = book.authors[0];
  const term = `intitle:${quote(book.title)}${author ? ` inauthor:${quote(author)}` : ''}`;
  const found = await searchGoogle(term, key, signal, MAX_GOOGLE_EDITIONS);
  const title = normalize(book.title);
  const editions = found.filter((other) => normalize(other.title) === title);
  // A edição de onde a pessoa veio sempre aparece.
  return editions.some((e) => e.externalId === book.externalId) ? editions : [book, ...editions];
}

async function fetchGoogleSynopsis(book: BookRef, key: string, signal: AbortSignal) {
  if (book.source === 'google' && book.externalId) {
    const volume = (await getJsonOrNull(
      `https://www.googleapis.com/books/v1/volumes/${encodeURIComponent(book.externalId)}?key=${key}`,
      signal,
    )) as GoogleVolume | null;
    const synopsis = cleanSynopsis(volume?.volumeInfo?.description);
    if (synopsis) return synopsis;
  }
  if (!book.isbn) return null;
  const matches = await searchGoogle(toSearchTerm(book.isbn), key, signal);
  return matches.find((match) => match.synopsis)?.synopsis ?? null;
}

/** "Fiction / Romance / General" vira ["Fiction", "Romance"]. */
function splitGoogleCategories(categories: string[] = []): string[] {
  const parts = categories.flatMap((c) => c.split('/')).map((part) => part.trim());
  return [...new Set(parts)].filter((part) => part && part !== 'General').slice(0, 3);
}

// ---------- Open Library ----------

/** Os textos vêm soltos ou dentro de um objeto, conforme a idade do registro. */
type OpenLibraryText = string | { value?: string };

const readText = (text: OpenLibraryText | undefined) =>
  typeof text === 'string' ? text : text?.value;

type OpenLibraryEdition = {
  key: string;
  title?: string;
  subtitle?: string;
  cover_i?: number;
  isbn?: string[];
  number_of_pages?: number;
  publisher?: string[];
  publish_date?: string[];
  language?: string[];
};

type OpenLibraryWork = {
  key: string;
  title?: string;
  subtitle?: string;
  author_name?: string[];
  cover_i?: number;
  edition_count?: number;
  number_of_pages_median?: number;
  description?: OpenLibraryText;
  editions?: { docs?: OpenLibraryEdition[] };
};

const EDITION_FIELDS = [
  'key',
  'title',
  'subtitle',
  'cover_i',
  'isbn',
  'number_of_pages',
  'publisher',
  'publish_date',
  'language',
];

const openLibraryCover = (id: number) => `https://covers.openlibrary.org/b/id/${id}-M.jpg`;

async function searchOpenLibrary(term: string, signal: AbortSignal) {
  const params = new URLSearchParams({
    q: term,
    // Dá preferência à edição em português de cada obra.
    lang: 'pt',
    limit: String(MAX_RESULTS),
    fields: [
      'key,title,subtitle,author_name,cover_i,number_of_pages_median,edition_count,description,editions',
      ...EDITION_FIELDS.map((f) => `editions.${f}`),
    ].join(','),
  });
  const data = (await getJson(`https://openlibrary.org/search.json?${params}`, signal)) as {
    docs?: OpenLibraryWork[];
  };
  return (data.docs ?? []).flatMap(fromOpenLibrary);
}

function fromOpenLibrary(work: OpenLibraryWork): CatalogBook[] {
  const edition = work.editions?.docs?.[0];
  const title = edition?.title ?? work.title;
  if (!title) return [];
  const cover = positiveOrNull(edition?.cover_i) ?? positiveOrNull(work.cover_i);
  const isbns = edition?.isbn ?? [];
  return [
    {
      source: 'openlibrary',
      externalId: edition?.key ?? work.key,
      title,
      subtitle: (edition ? edition.subtitle : work.subtitle) ?? null,
      originalTitle: work.title && work.title !== title ? work.title : null,
      authors: uniqueNames(work.author_name ?? []),
      // Sem as páginas da edição, a mediana das edições é uma boa estimativa.
      totalPages:
        positiveOrNull(edition?.number_of_pages) ?? positiveOrNull(work.number_of_pages_median),
      isbn: isbns.find((i) => i.length === 13) ?? isbns[0] ?? null,
      coverUrl: cover ? openLibraryCover(cover) : null,
      // Os assuntos da Open Library são muitos, em inglês e misturados; não servem como gênero.
      genres: [],
      publisher: edition?.publisher?.[0] ?? null,
      year: findYear(edition?.publish_date?.[0]),
      synopsis: cleanSynopsis(readText(work.description)),
      language: editionLanguage(edition?.language),
      workId: work.key,
      editionCount: work.edition_count ?? null,
    },
  ];
}

/** Uma edição bilíngue com português conta como português. */
function editionLanguage(languages: string[] = []): string | null {
  const codes = languages.map(languageCode);
  return codes.find((code) => code === 'pt') ?? codes[0] ?? null;
}

/** Registro completo de uma edição, com campos diferentes dos da busca. */
type OpenLibraryEditionRecord = {
  key: string;
  title?: string;
  subtitle?: string;
  covers?: number[];
  isbn_13?: string[];
  isbn_10?: string[];
  number_of_pages?: number;
  publishers?: string[];
  publish_date?: string;
  languages?: { key: string }[];
  description?: OpenLibraryText;
};

async function fetchOpenLibraryEditions(book: CatalogBook, workId: string, signal: AbortSignal) {
  const data = (await getJson(
    `https://openlibrary.org${workId}/editions.json?limit=${MAX_OPEN_LIBRARY_EDITIONS}`,
    signal,
  )) as { entries?: OpenLibraryEditionRecord[] };
  return (data.entries ?? []).map((edition): CatalogBook => {
    // A Open Library usa -1 para capa removida.
    const cover = edition.covers?.find((id) => id > 0);
    return {
      ...book,
      externalId: edition.key,
      title: edition.title ?? book.title,
      subtitle: edition.subtitle ?? null,
      // Capa e páginas são só as da própria edição: é por elas que se reconhece o livro.
      totalPages: positiveOrNull(edition.number_of_pages),
      isbn: edition.isbn_13?.[0] ?? edition.isbn_10?.[0] ?? null,
      coverUrl: cover ? openLibraryCover(cover) : null,
      publisher: edition.publishers?.[0] ?? null,
      year: findYear(edition.publish_date),
      synopsis: cleanSynopsis(readText(edition.description)) ?? book.synopsis,
      language: editionLanguage(edition.languages?.map((l) => l.key.replace('/languages/', ''))),
    };
  });
}

/** A sinopse costuma ficar na obra; algumas edições têm a própria. */
async function fetchOpenLibrarySynopsis(book: BookRef, signal: AbortSignal) {
  // O id já é um caminho: "/books/OL1M" ou "/works/OL1W".
  const path =
    book.source === 'openlibrary' && book.externalId
      ? book.externalId
      : book.isbn
        ? `/isbn/${encodeURIComponent(book.isbn)}`
        : null;
  if (!path) return null;

  type OpenLibraryRecord = { description?: OpenLibraryText; works?: { key: string }[] };
  const load = async (recordPath: string) =>
    (await getJsonOrNull(
      `https://openlibrary.org${recordPath}.json`,
      signal,
    )) as OpenLibraryRecord | null;

  const record = await load(path);
  const synopsis = cleanSynopsis(readText(record?.description));
  const workKey = record?.works?.[0]?.key;
  if (synopsis || !workKey) return synopsis;
  return cleanSynopsis(readText((await load(workKey))?.description));
}

/** A Open Library repete o autor com grafias diferentes ("Júnior" e "Junior"). */
function uniqueNames(names: string[]): string[] {
  const seen = new Set<string>();
  return names.filter((name) => {
    const key = normalize(name);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
