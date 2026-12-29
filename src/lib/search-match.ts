/**
 * Diz quais resultados da busca têm mesmo o que a pessoa digitou. As fontes
 * procuram também dentro do texto dos livros e devolvem títulos sem relação.
 */
import { parseIsbn, type CatalogBook } from './book-search';

/** Palavras que não ajudam a reconhecer um livro. */
const STOPWORDS = new Set(
  'a as o os e um uma de da das do dos em no na nos nas para por com the an of and'.split(' '),
);
/** Palavras menores que isto precisam estar iguais: uma letra trocada já muda tudo. */
const MIN_FUZZY_LENGTH = 5;

const toWords = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);

/** Se as palavras são iguais ou diferem por uma letra trocada, a mais ou a menos. */
function isClose(a: string, b: string): boolean {
  if (a === b) return true;
  const [short, long] = a.length <= b.length ? [a, b] : [b, a];
  if (short.length < MIN_FUZZY_LENGTH || long.length - short.length > 1) return false;
  let i = 0;
  while (i < short.length && short[i] === long[i]) i += 1;
  return short.slice(short.length === long.length ? i + 1 : i) === long.slice(i + 1);
}

/** Se todas as palavras importantes da busca estão no título, no subtítulo ou nos autores. */
function matches(query: string[], book: CatalogBook): boolean {
  const found = toWords(
    [book.title, book.subtitle, book.originalTitle, ...book.authors].filter(Boolean).join(' '),
  );
  return query.every((word) => found.some((other) => isClose(word, other)));
}

/** Separa os livros que correspondem à busca dos outros, sem mudar a ordem de cada grupo. */
export function splitMatches(
  query: string,
  books: CatalogBook[],
): { matching: CatalogBook[]; others: CatalogBook[] } {
  // Pelo ISBN a busca já é exata.
  if (parseIsbn(query)) return { matching: books, others: [] };
  const words = toWords(query);
  const important = words.filter((word) => !STOPWORDS.has(word));
  const wanted = important.length > 0 ? important : words;
  return {
    matching: books.filter((book) => matches(wanted, book)),
    others: books.filter((book) => !matches(wanted, book)),
  };
}
