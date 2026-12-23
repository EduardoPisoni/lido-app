import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Keyboard, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CatalogBookCard } from '@/components/catalog-book-card';
import { SynopsisText } from '@/components/synopsis';
import { Button, Text, TextField } from '@/components/ui';
import { findShelved, getShelvedBooks } from '@/db/books';
import { useDbQuery } from '@/db/use-db-query';
import {
  parseIsbn,
  searchBooks,
  type CatalogBook,
  type SearchResult,
} from '@/lib/book-search';
import { openCatalogBook } from '@/lib/catalog-actions';
import { formatNumber } from '@/lib/format';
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

  const openEditions = (book: CatalogBook) =>
    router.push({ pathname: '/livro/edicoes', params: { status, livro: JSON.stringify(book) } });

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
        <CatalogBookCard
          book={item}
          shelved={findShelved(shelved, item) !== undefined}
          onPress={() => openCatalogBook(item, shelved, status)}>
          {item.synopsis ? <SynopsisText text={item.synopsis} lines={3} variant="caption" /> : null}
          {/* Sem a contagem (Google Books), só dá para saber abrindo. */}
          {item.editionCount === null || item.editionCount > 1 ? (
            <Button
              label={
                item.editionCount === null
                  ? 'Ver outras edições'
                  : `Ver as ${formatNumber(item.editionCount)} edições`
              }
              variant="secondary"
              icon="library-outline"
              onPress={() => openEditions(item)}
            />
          ) : null}
        </CatalogBookCard>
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

const styles = StyleSheet.create({
  content: { padding: Spacing.md, gap: Spacing.md },
  header: { gap: Spacing.md },
});
