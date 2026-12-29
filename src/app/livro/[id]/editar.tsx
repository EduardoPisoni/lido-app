import { router, useLocalSearchParams } from 'expo-router';

import { BookForm } from '@/components/book-form';
import { BookNotFound } from '@/components/book-not-found';
import { getReadingDetails, updateBook } from '@/db/books';
import { db } from '@/db/client';
import { useDbQuery } from '@/db/use-db-query';

export default function EditBookScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const book = useDbQuery((db) => getReadingDetails(db, Number(id)));

  if (!book) return <BookNotFound />;

  return (
    <BookForm
      book={book}
      // Um livro importado do Goodreads tem endereço de capa, mas a imagem pode não existir.
      asksCoverColor={!book.coverUrl || book.source === 'manual'}
      submitLabel="Salvar alterações"
      onSubmit={(input) => {
        updateBook(db, book, input);
        if (router.canGoBack()) router.back();
        else router.replace({ pathname: '/livro/[id]', params: { id } });
      }}
    />
  );
}
