/**
 * Busca, ordenação e agrupamento dos livros da Estante. Tudo roda na memória,
 * sobre o que `getShelfItems` devolveu.
 */
import type { ShelfItem } from '@/db/books';

export const SHELF_SORTS = ['recent', 'rating', 'title', 'author'] as const;
export type ShelfSort = (typeof SHELF_SORTS)[number];

export const SORT_LABELS: Record<ShelfSort, string> = {
  recent: 'Mais recentes',
  rating: 'Mais estrelas',
  title: 'Título (A–Z)',
  author: 'Autor (A–Z)',
};

const collator = new Intl.Collator('pt-BR', { sensitivity: 'base', numeric: true });

/** Minúsculas e sem acento, para "memorias" achar "Memórias". */
function normalize(text: string): string {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

/** Livros cujo título ou algum autor contém o texto buscado. */
export function filterShelf(items: ShelfItem[], query: string): ShelfItem[] {
  const q = normalize(query.trim());
  if (!q) return items;
  return items.filter(
    (item) =>
      normalize(item.title).includes(q) || item.authors.some((a) => normalize(a).includes(q)),
  );
}

/**
 * Data que define "recente": o término dos lidos e abandonados, o início dos
 * demais. Sem data vai para o fim, e ali os adicionados por último vêm antes.
 */
function activityDate(item: ShelfItem): string {
  const finished = item.status === 'read' || item.status === 'abandoned';
  return (finished ? item.finishedOn : item.startedOn) ?? '';
}

const byRecent = (a: ShelfItem, b: ShelfItem) =>
  activityDate(b).localeCompare(activityDate(a)) || b.readingId - a.readingId;

export function sortShelf(items: ShelfItem[], sort: ShelfSort): ShelfItem[] {
  const sorted = [...items];
  switch (sort) {
    case 'recent':
      return sorted.sort(byRecent);
    case 'rating':
      // Livros sem nota vão para o fim. No empate, os mais recentes primeiro.
      return sorted.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0) || byRecent(a, b));
    case 'title':
      return sorted.sort((a, b) => collator.compare(a.title, b.title));
    case 'author':
      // Livros sem autor vão para o fim.
      return sorted.sort(
        (a, b) =>
          Number(a.authors.length === 0) - Number(b.authors.length === 0) ||
          collator.compare(a.authors[0] ?? '', b.authors[0] ?? '') ||
          collator.compare(a.title, b.title),
      );
  }
}

export type ShelfGroup = { title: string | null; items: ShelfItem[] };

/** Agrupa pelo ano de término, na ordem em que cada ano aparece pela primeira vez. */
export function groupByFinishYear(items: ShelfItem[]): ShelfGroup[] {
  const groups = new Map<string, ShelfItem[]>();
  for (const item of items) {
    const title = item.finishedOn?.slice(0, 4) ?? 'Sem data';
    const group = groups.get(title);
    if (group) group.push(item);
    else groups.set(title, [item]);
  }
  return Array.from(groups, ([title, groupItems]) => ({ title, items: groupItems }));
}

/**
 * Para a estante inteira: "Lendo" no topo, os lidos pelo ano de término
 * (os sem data por último), os abandonados e "Quero ler" no fim.
 */
export function groupByStatusAndYear(items: ShelfItem[]): ShelfGroup[] {
  const withStatus = (status: ShelfItem['status']) =>
    items.filter((item) => item.status === status);
  return [
    { title: 'Lendo', items: withStatus('reading') },
    ...groupByFinishYear(withStatus('read')),
    { title: 'Abandonados', items: withStatus('abandoned') },
    { title: 'Quero ler', items: withStatus('want_to_read') },
  ].filter((group) => group.items.length > 0);
}

export type ShelfRow =
  | { kind: 'header'; key: string; title: string; count: number }
  | { kind: 'books'; key: string; items: ShelfItem[] };

/** Linhas da lista: um cabeçalho por grupo com título e os livros em linhas de `columns`. */
export function buildShelfRows(groups: ShelfGroup[], columns: number): ShelfRow[] {
  const rows: ShelfRow[] = [];
  for (const group of groups) {
    if (group.title !== null) {
      rows.push({
        kind: 'header',
        key: `h-${group.title}`,
        title: group.title,
        count: group.items.length,
      });
    }
    for (let i = 0; i < group.items.length; i += columns) {
      const items = group.items.slice(i, i + columns);
      rows.push({ kind: 'books', key: `b-${items[0].readingId}`, items });
    }
  }
  return rows;
}
