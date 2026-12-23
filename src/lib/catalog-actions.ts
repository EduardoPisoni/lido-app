import { router } from 'expo-router';

import { findShelved, type ShelvedBook } from '@/db/books';

import type { CatalogBook } from './book-search';

/** Abre um livro da busca no cadastro, já preenchido, ou na estante, se já estiver lá. */
export function openCatalogBook(
  book: CatalogBook,
  shelved: ShelvedBook[],
  status: string | undefined,
) {
  const onShelf = findShelved(shelved, book);
  if (onShelf) {
    // Já cadastrado: abre o livro em vez de criar outro igual.
    router.dismissTo('/estante');
    router.push({ pathname: '/livro/[id]', params: { id: onShelf.readingId } });
    return;
  }
  router.push({ pathname: '/livro/novo', params: { status, livro: JSON.stringify(book) } });
}

/** Lê o livro que uma tela passou para outra em JSON. */
export function parseCatalogBook(json: string | undefined): CatalogBook | undefined {
  if (!json) return undefined;
  try {
    return JSON.parse(json) as CatalogBook;
  } catch {
    return undefined;
  }
}
