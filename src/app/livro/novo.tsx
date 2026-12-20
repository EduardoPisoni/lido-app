import { router, useLocalSearchParams } from 'expo-router';

import { BookForm } from '@/components/book-form';
import { createManualBook } from '@/db/books';
import { db } from '@/db/client';
import { READING_STATUSES } from '@/db/schema';

export default function NewBookScreen() {
  const params = useLocalSearchParams<{ status?: string }>();

  return (
    <BookForm
      initialStatus={READING_STATUSES.find((s) => s === params.status)}
      submitLabel="Salvar livro"
      onSubmit={(input) => {
        createManualBook(db, input);
        if (router.canGoBack()) router.back();
        else router.replace('/estante');
      }}
    />
  );
}
