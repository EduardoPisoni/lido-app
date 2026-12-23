import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CatalogBookCard } from '@/components/catalog-book-card';
import { Button, Text } from '@/components/ui';
import { findShelved, getShelvedBooks } from '@/db/books';
import { useDbQuery } from '@/db/use-db-query';
import { fetchEditions, type CatalogBook } from '@/lib/book-search';
import { openCatalogBook, parseCatalogBook } from '@/lib/catalog-actions';
import { formatNumber } from '@/lib/format';
import { Spacing, useColors } from '@/theme';

type EditionsState = { phase: 'loading' | 'error' } | { phase: 'done'; editions: CatalogBook[] };

/** Edições de um livro da busca (`livro`, em JSON). A escolhida abre no formulário. */
export default function EditionsScreen() {
  const { status, livro } = useLocalSearchParams<{ status?: string; livro?: string }>();
  const insets = useSafeAreaInsets();
  const colors = useColors();
  const shelved = useDbQuery((db) => getShelvedBooks(db));
  const [state, setState] = useState<EditionsState>({ phase: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const book = parseCatalogBook(livro);

  useEffect(() => {
    const controller = new AbortController();
    const load = async () => {
      try {
        const target = parseCatalogBook(livro);
        const editions = target ? await fetchEditions(target, controller.signal) : [];
        if (!controller.signal.aborted) setState({ phase: 'done', editions });
      } catch {
        if (!controller.signal.aborted) setState({ phase: 'error' });
      }
    };
    void load();
    return () => controller.abort();
  }, [livro, attempt]);

  const retry = () => {
    setState({ phase: 'loading' });
    setAttempt((n) => n + 1);
  };

  const editions = state.phase === 'done' ? state.editions : [];

  return (
    <FlatList
      data={editions}
      keyExtractor={(edition) => edition.externalId}
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.lg }]}
      renderItem={({ item }) => (
        <CatalogBookCard
          book={item}
          shelved={findShelved(shelved, item) !== undefined}
          onPress={() => openCatalogBook(item, shelved, status)}
        />
      )}
      ListHeaderComponent={
        <View style={styles.header}>
          {book ? <Text variant="heading">{book.title}</Text> : null}
          {state.phase === 'loading' ? (
            <ActivityIndicator color={colors.primary} accessibilityLabel="Buscando edições" />
          ) : null}
          {state.phase === 'error' ? (
            <>
              <Text color="textSecondary" accessibilityLiveRegion="polite">
                Não foi possível buscar as edições agora. Confira sua conexão e tente de novo.
              </Text>
              <Button label="Tentar de novo" icon="refresh-outline" onPress={retry} />
            </>
          ) : null}
          {state.phase === 'done' ? (
            <Text variant="caption" color="textSecondary" accessibilityLiveRegion="polite">
              {describeEditions(editions)}
            </Text>
          ) : null}
        </View>
      }
    />
  );
}

function describeEditions(editions: CatalogBook[]): string {
  const count = editions.length;
  if (count === 0) return 'Nenhuma edição encontrada.';
  if (count === 1) return '1 edição encontrada.';
  const order = editions[0].language === 'pt' ? ', começando pelas em português' : '';
  return `${formatNumber(count)} edições${order}.`;
}

const styles = StyleSheet.create({
  content: { padding: Spacing.md, gap: Spacing.md },
  header: { gap: Spacing.sm },
});
