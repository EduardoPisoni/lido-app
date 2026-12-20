import { router, useLocalSearchParams } from 'expo-router';

import { BookForm } from '@/components/book-form';
import { createBook } from '@/db/books';
import { db } from '@/db/client';
import { READING_STATUSES } from '@/db/schema';
import type { CatalogBook } from '@/lib/book-search';

/**
 * Cadastro de livro. `livro` é o resultado escolhido na busca, em JSON. No
 * cadastro manual, `titulo` ou `isbn` trazem o que a pessoa tinha digitado.
 */
export default function NewBookScreen() {
  const params = useLocalSearchParams<{
    status?: string;
    livro?: string;
    titulo?: string;
    isbn?: string;
  }>();
  const catalog = parseCatalogBook(params.livro);

  return (
    <BookForm
      prefill={catalog ?? { title: params.titulo ?? '', authors: [], totalPages: null }}
      initialStatus={READING_STATUSES.find((s) => s === params.status)}
      submitLabel="Salvar livro"
      onSubmit={(input) => {
        createBook(db, input, catalog ?? { source: 'manual', isbn: params.isbn ?? null });
        // Fecha também a busca, que fica por baixo deste modal.
        router.dismissTo('/estante');
      }}
    />
  );
}

function parseCatalogBook(json: string | undefined): CatalogBook | undefined {
  if (!json) return undefined;
  try {
    return JSON.parse(json) as CatalogBook;
  } catch {
    // Link inválido: abre o cadastro em branco.
    return undefined;
  }
}
