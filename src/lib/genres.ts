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
