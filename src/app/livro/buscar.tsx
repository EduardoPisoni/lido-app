import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Keyboard, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CatalogBookCard } from '@/components/catalog-book-card';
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
import { openCatalogBook } from '@/lib/catalog-actions';
import { formatNumber } from '@/lib/format';
import { splitMatches } from '@/lib/search-match';
import { Spacing, useColors } from '@/theme';

type SearchState =
  | { phase: 'idle' | 'loading' | 'error' }
  /** `query` é o que foi buscado: o campo pode já ter outro texto */
  | { phase: 'done'; query: string; result: SearchResult };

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
      if (!controller.signal.aborted) setState({ phase: 'done', query, result });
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

  const { matching, others } =
    state.phase === 'done'
      ? splitMatches(state.query, state.result.books)
      : { matching: [], others: [] };
  // Os que correspondem à busca vêm antes, separados dos que só se parecem.
  const books = [...matching, ...others];
  const noMatch = state.phase === 'done' && matching.length === 0;

  return (
    <FlatList
      data={books}
      keyExtractor={(book) => `${book.source}:${book.externalId}`}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.lg }]}
      renderItem={({ item, index }) => (
        <View style={styles.item}>
          {index === matching.length ? (
            <Text variant="heading" accessibilityRole="header">
              {noMatch ? 'Parecidos com a sua busca' : 'Outros resultados'}
            </Text>
          ) : null}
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
        </View>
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
          {/* Sem o livro certo, o botão vai em destaque para o aviso abaixo. */}
          {noMatch ? null : (
            <Button
              label="Cadastrar manualmente"
              variant="secondary"
              icon="create-outline"
              onPress={openManualForm}
            />
          )}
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
            <>
              {noMatch ? (
                <Card>
                  <View accessibilityLiveRegion="polite" style={styles.notice}>
                    <Text variant="heading">
                      {books.length > 0 ? 'Não achamos exatamente isso' : 'Nenhum livro encontrado'}
                    </Text>
                    <Text color="textSecondary">
                      {books.length > 0
                        ? 'Confira os parecidos abaixo, tente outro termo ou cadastre o livro à mão.'
                        : 'Tente outro termo ou cadastre o livro à mão.'}
                    </Text>
                  </View>
                  <Button
                    label="Cadastrar manualmente"
                    icon="create-outline"
                    onPress={openManualForm}
                  />
                </Card>
              ) : null}
              {books.length > 0 ? (
                <Text variant="caption" color="textSecondary" accessibilityLiveRegion="polite">
                  {`Resultados: ${SOURCE_NAMES[state.result.source]}`}
                </Text>
              ) : null}
            </>
          ) : null}
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.md, gap: Spacing.md },
  header: { gap: Spacing.md },
  item: { gap: Spacing.md },
  notice: { gap: Spacing.xs },
});
