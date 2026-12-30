import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';

import { BookNotFound } from '@/components/book-not-found';
import { FieldGroup, FormScreen } from '@/components/form';
import { Button, ChipGroup, Text, TextField } from '@/components/ui';
import { getReadingDetails } from '@/db/books';
import { db } from '@/db/client';
import { createNote, deleteNote, getNote, updateNote } from '@/db/notes';
import type { Note, NoteKind } from '@/db/schema';
import { useDbQuery } from '@/db/use-db-query';
import { onlyDigits } from '@/lib/format';

const KIND_OPTIONS: { value: NoteKind; label: string }[] = [
  { value: 'note', label: 'Anotação' },
  { value: 'quote', label: 'Citação' },
];

/** Nova anotação do livro ou, com `nota`, edição de uma que já existe. */
export default function NoteScreen() {
  const { id, nota } = useLocalSearchParams<{ id: string; nota?: string }>();
  const book = useDbQuery((db) => getReadingDetails(db, Number(id)));
  const note = useDbQuery((db) => (nota ? getNote(db, Number(nota)) : null));

  if (!book || (nota && !note)) return <BookNotFound />;

  return (
    <NoteForm
      // Recomeça o formulário se a anotação mudar.
      key={note?.id ?? 'nova'}
      bookTitle={book.title}
      bookId={book.bookId}
      totalPages={book.totalPages}
      note={note}
    />
  );
}

function NoteForm({
  bookTitle,
  bookId,
  totalPages,
  note,
}: {
  bookTitle: string;
  bookId: number;
  totalPages: number | null;
  note: Note | null;
}) {
  const [kind, setKind] = useState<NoteKind>(note?.kind ?? 'note');
  const [text, setText] = useState(note?.text ?? '');
  const [pageText, setPageText] = useState(note?.page ? String(note.page) : '');
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState<{ text?: string; page?: string }>({});

  const close = () => {
    if (router.canGoBack()) router.back();
  };

  const save = () => {
    const trimmed = text.trim();
    const page = pageText ? Number(pageText) : null;
    const next: typeof errors = {};
    if (!trimmed) next.text = kind === 'quote' ? 'Escreva o trecho.' : 'Escreva a anotação.';
    if (page !== null && (page < 1 || (totalPages !== null && page > totalPages))) {
      next.page = totalPages
        ? `Use uma página de 1 a ${totalPages}.`
        : 'Use uma página a partir de 1.';
    }
    setErrors(next);
    if (next.text || next.page) return;

    setSubmitted(true);
    const input = { kind, text: trimmed, page };
    if (note) updateNote(db, note.id, input);
    else createNote(db, bookId, input);
    close();
  };

  const confirmDelete = () => {
    if (!note) return;
    Alert.alert(
      kind === 'quote' ? 'Excluir esta citação?' : 'Excluir esta anotação?',
      'Ela será apagada deste livro.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: () => {
            // Fecha antes de apagar, para a tela não mostrar "não encontrado" ao sair.
            close();
            deleteNote(db, note.id);
          },
        },
      ],
    );
  };

  return (
    <FormScreen>
      <Text variant="heading">{bookTitle}</Text>
      <FieldGroup label="Tipo">
        <ChipGroup options={KIND_OPTIONS} value={kind} onChange={setKind} />
      </FieldGroup>
      <TextField
        label={kind === 'quote' ? 'Trecho do livro' : 'Anotação'}
        value={text}
        onChangeText={setText}
        error={errors.text}
        multiline
        autoFocus={!note}
      />
      <TextField
        label="Página (opcional)"
        value={pageText}
        onChangeText={(t) => setPageText(onlyDigits(t))}
        error={errors.page}
        keyboardType="number-pad"
        maxLength={5}
      />
      <Button
        label={note ? 'Salvar alterações' : 'Salvar anotação'}
        icon="checkmark"
        onPress={save}
        disabled={submitted}
      />
      {note ? (
        <Button
          label={kind === 'quote' ? 'Excluir citação' : 'Excluir anotação'}
          variant="danger"
          icon="trash-outline"
          onPress={confirmDelete}
        />
      ) : null}
    </FormScreen>
  );
}
