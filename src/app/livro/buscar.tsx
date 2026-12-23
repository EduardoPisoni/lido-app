import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Keyboard, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BookCover } from '@/components/book-cover';
import { SynopsisText } from '@/components/synopsis';
import { Button, Card, Text, TextField } from '@/components/ui';
import { findShelved, getShelvedBooks } from '@/db/books';
import { useDbQuery } from '@/db/use-db-query';
import {
  parseIsbn,
  searchBooks,
  type CatalogBook,
  type SearchResult,
} from '@/lib/book-search';
import { Spacing, useColors } from '@/theme';

type SearchState =
  | { phase: 'idle' | 'loading' | 'error' }
  | { phase: 'done'; result: SearchResult };

const SOURCE_NAMES = { google: 'Google Books', openlibrary: 'Open Library' };

/** Busca um livro na internet. O escolhido abre no formulário, já preenchido. */
export default function SearchBookScreen() {
  const { status } = useLocalSearchParams<{ status?: string }>();
  const insets = useSafeAreaInsets();
  const colors = useColors();
  const shelved = useDbQuery((db) => getShelvedBooks(db));
  const [query, setQuery] = useState('');
  const [state, setState] = useState<SearchState>({ phase: 'idle' });
  const request = useRef<AbortController | null>(null);

  useEffect(() => () => request.current?.abort(), []);

  // Busca só ao confirmar, e não a cada letra, para não gastar a cota diária da API.
  const search = async () => {
    if (!query.trim()) return;
    Keyboard.dismiss();
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setState({ phase: 'loading' });
    try {
      const result = await searchBooks(query, controller.signal);
      if (!controller.signal.aborted) setState({ phase: 'done', result });
    } catch {
      if (!controller.signal.aborted) setState({ phase: 'error' });
    }
  };

  const openResult = (book: CatalogBook) => {
    const onShelf = findShelved(shelved, book);
    if (onShelf) {
      // Já cadastrado: abre o livro em vez de criar outro igual.
      router.dismissTo('/estante');
      router.push({ pathname: '/livro/[id]', params: { id: onShelf.readingId } });
      return;
    }
    router.push({ pathname: '/livro/novo', params: { status, livro: JSON.stringify(book) } });
  };

  const openManualForm = () => {
    const isbn = parseIsbn(query);
    const typed = isbn ? { isbn } : { titulo: query.trim() };
    router.push({ pathname: '/livro/novo', params: { status, ...typed } });
  };

  const books = state.phase === 'done' ? state.result.books : [];

  return (
    <FlatList
      data={books}
      keyExtractor={(book) => `${book.source}:${book.externalId}`}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.lg }]}
      renderItem={({ item }) => (
        <ResultCard
          book={item}
          shelved={findShelved(shelved, item) !== undefined}
          onPress={() => openResult(item)}
        />
      )}
      ListHeaderComponent={
        <View style={styles.header}>
          <TextField
            label="Título, autor ou ISBN"
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={search}
            returnKeyType="search"
            autoCorrect={false}
            autoFocus
          />
          <Button label="Buscar" icon="search" onPress={search} disabled={state.phase === 'loading'} />
          <Button
            label="Cadastrar manualmente"
            variant="secondary"
            icon="create-outline" onPress={openManualForm} />
          {state.phase === 'loading' ? (
            <ActivityIndicator color={colors.primary} accessibilityLabel="Buscando" />
          ) : null}
          {state.phase === 'error' ? (
            <Text color="textSecondary" accessibilityLiveRegion="polite">
              Não foi possível buscar agora. Confira sua conexão e tente de novo, ou cadastre o
              livro manualmente.
            </Text>
          ) : null}
          {state.phase === 'done' ? (
            <Text variant="caption" color="textSecondary" accessibilityLiveRegion="polite">
              {books.length > 0
                ? `Resultados: ${SOURCE_NAMES[state.result.source]}`
                : 'Nenhum livro encontrado. Tente outro termo ou cadastre manualmente.'}
            </Text>
          ) : null}
        </View>
      }
    />
  );
}

function ResultCard({
  book,
  shelved,
  onPress,
}: {
  book: CatalogBook;
  shelved: boolean;
  onPress: () => void;
}) {
  const details = [
    book.publisher,
    book.year,
    book.totalPages ? `${book.totalPages} páginas` : null,
  ].filter(Boolean);
  return (
    <Card>
      <Pressable
        accessibilityRole="button"
        onPress={onPress}
        style={({ pressed }) => [styles.result, pressed && { opacity: 0.8 }]}>
        <BookCover url={book.coverUrl} />
        <View style={styles.resultText}>
          <Text variant="bodyStrong">{book.title}</Text>
          {book.subtitle ? <Text variant="caption">{book.subtitle}</Text> : null}
          {book.authors.length > 0 ? (
            <Text color="textSecondary">{book.authors.join(', ')}</Text>
          ) : null}
          {details.length > 0 ? (
            <Text variant="caption" color="textSecondary">
              {details.join(' · ')}
            </Text>
          ) : null}
          {shelved ? (
            <Text variant="caption" color="accentText">
              Já está na sua estante
            </Text>
          ) : null}
        </View>
      </Pressable>
      {/* Fora do botão, para "Ver mais" ser tocável também com o leitor de tela. */}
      {book.synopsis ? <SynopsisText text={book.synopsis} lines={3} variant="caption" /> : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.md, gap: Spacing.md },
  header: { gap: Spacing.md },
  result: { flexDirection: 'row', gap: Spacing.md },
  resultText: { flex: 1, gap: Spacing.xs },
});
