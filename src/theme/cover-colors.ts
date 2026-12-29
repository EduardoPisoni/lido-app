import type { CoverColor } from '@/db/schema';

/** Cores para a capa de um livro sem imagem. Iguais nos dois temas, com o ícone em branco. */
export const COVER_COLORS: Record<CoverColor, { name: string; hex: string }> = {
  teal: { name: 'Verde', hex: '#1F5F5B' },
  blue: { name: 'Azul', hex: '#2F5D8C' },
  purple: { name: 'Roxo', hex: '#6B4E8E' },
  pink: { name: 'Rosa', hex: '#A84D73' },
  red: { name: 'Vermelho', hex: '#A23B3B' },
  orange: { name: 'Laranja', hex: '#B8622E' },
  yellow: { name: 'Amarelo', hex: '#A87B1F' },
  gray: { name: 'Cinza', hex: '#565B63' },
};
