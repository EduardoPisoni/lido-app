import type { BookFormat, ReadingStatus } from '@/db/schema';

/** Ordem e nomes das prateleiras da Estante. */
export const SHELVES: { status: ReadingStatus; label: string }[] = [
  { status: 'reading', label: 'Lendo' },
  { status: 'want_to_read', label: 'Quero ler' },
  { status: 'read', label: 'Lidos' },
  { status: 'abandoned', label: 'Abandonados' },
];

export const STATUS_LABEL: Record<ReadingStatus, string> = {
  reading: 'Lendo',
  want_to_read: 'Quero ler',
  read: 'Lido',
  abandoned: 'Abandonado',
};

export const FORMAT_LABEL: Record<BookFormat, string> = {
  physical: 'Físico',
  ebook: 'E-book',
  audiobook: 'Audiobook',
};

/** "2026-12-03" vira "03/12/2026". */
export function formatDate(iso: string | null): string {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}
