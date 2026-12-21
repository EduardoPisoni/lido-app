/** Nomes em português dos valores guardados no banco. */
import type { BookFormat, ReadingStatus, SessionLocation } from './schema';

export const STATUS_OPTIONS: { value: ReadingStatus; label: string }[] = [
  { value: 'want_to_read', label: 'Quero ler' },
  { value: 'reading', label: 'Lendo' },
  { value: 'read', label: 'Lido' },
  { value: 'abandoned', label: 'Abandonado' },
];

export const LOCATION_OPTIONS: { value: SessionLocation; label: string }[] = [
  { value: 'home', label: 'Casa' },
  { value: 'commute', label: 'Trajeto' },
  { value: 'work', label: 'Trabalho' },
  { value: 'other', label: 'Outro lugar' },
];

export const FORMAT_LABELS: Record<BookFormat, string> = {
  physical: 'Físico',
  ebook: 'E-book',
  audiobook: 'Audiobook',
};
