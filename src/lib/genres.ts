/**
 * Nomes de gênero em português. O Google Books devolve as categorias em
 * inglês; as mais comuns são traduzidas, as outras ficam como vieram.
 */
const TRANSLATIONS: Record<string, string> = {
  'fiction': 'Ficção',
  'literary fiction': 'Ficção literária',
  'juvenile fiction': 'Infantojuvenil',
  'juvenile nonfiction': 'Infantojuvenil',
  'young adult fiction': 'Jovem adulto',
  'young adult nonfiction': 'Jovem adulto',
  'science fiction': 'Ficção científica',
  'fantasy': 'Fantasia',
  'romance': 'Romance',
  'mystery': 'Mistério',
  'mystery & detective': 'Mistério',
  'thrillers': 'Suspense',
  'suspense': 'Suspense',
  'horror': 'Terror',
  'classics': 'Clássico',
  'short stories': 'Contos',
  'poetry': 'Poesia',
  'drama': 'Teatro',
  'comics & graphic novels': 'Quadrinhos',
  'humor': 'Humor',
  'biography & autobiography': 'Biografia',
  'biography': 'Biografia',
  'history': 'História',
  'philosophy': 'Filosofia',
  'psychology': 'Psicologia',
  'religion': 'Religião',
  'science': 'Ciência',
  'technology & engineering': 'Tecnologia',
  'computers': 'Computação',
  'business & economics': 'Negócios',
  'self-help': 'Autoajuda',
  'political science': 'Política',
  'social science': 'Ciências sociais',
  'education': 'Educação',
  'health & fitness': 'Saúde',
  'cooking': 'Culinária',
  'travel': 'Viagem',
  'art': 'Arte',
  'music': 'Música',
  'nature': 'Natureza',
  'true crime': 'Crime real',
  'literary criticism': 'Crítica literária',
  'language arts & disciplines': 'Linguagem',
  'family & relationships': 'Família e relacionamentos',
  'body, mind & spirit': 'Espiritualidade',
  'sports & recreation': 'Esportes',
  'nonfiction': 'Não ficção',
};

/** Nome do gênero para mostrar: traduzido quando conhecido, senão o original. */
export function genreLabel(genre: string): string {
  const name = genre.trim();
  return TRANSLATIONS[name.toLowerCase()] ?? name;
}

/** Os gêneros oferecidos primeiro no formulário de livro. */
export const COMMON_GENRES = [
  'Romance',
  'Ficção',
  'Fantasia',
  'Ficção científica',
  'Suspense',
  'Mistério',
  'Terror',
  'Clássico',
  'Contos',
  'Poesia',
  'Jovem adulto',
  'Infantojuvenil',
  'Não ficção',
  'Biografia',
  'História',
  'Autoajuda',
];

/** Os demais, em ordem alfabética. */
export const OTHER_GENRES = [
  ...new Set([...Object.values(TRANSLATIONS), 'Crônicas', 'Diário', 'Ensaio', 'Novela']),
]
  .filter((genre) => !COMMON_GENRES.includes(genre))
  .sort((a, b) => a.localeCompare(b, 'pt-BR'));

const genreKey = (genre: string) =>
  genre.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

/**
 * Marca ou desmarca um gênero; com `keep`, só marca. Um escrito à mão usa o nome da
 * lista se só mudar em acentos ou maiúsculas, para não virar outro nas estatísticas.
 */
export function toggleGenre(selected: string[], typed: string, keep = false): string[] {
  const label = genreLabel(typed);
  const key = genreKey(label);
  if (!key) return selected;
  if (selected.some((genre) => genreKey(genre) === key)) {
    return keep ? selected : selected.filter((genre) => genreKey(genre) !== key);
  }
  const known = [...COMMON_GENRES, ...OTHER_GENRES].find((genre) => genreKey(genre) === key);
  return [...selected, known ?? label];
}

/** Os gêneros como aparecem para a pessoa, sem repetir. */
export function genreLabels(genres: string[]): string[] {
  return [...new Set(genres.map(genreLabel))].filter(Boolean);
}
