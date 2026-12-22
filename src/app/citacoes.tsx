import { FlatList, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { QuoteItem } from '@/components/quote-item';
import { Text } from '@/components/ui';
import { getQuotes } from '@/db/notes';
import { useDbQuery } from '@/db/use-db-query';
import { formatNumber } from '@/lib/format';
import { Spacing } from '@/theme';

/** Citações de todos os livros, das mais recentes para as mais antigas. */
export default function QuotesScreen() {
  const insets = useSafeAreaInsets();
  const quotes = useDbQuery((db) => getQuotes(db));

  return (
    <FlatList
      data={quotes}
      keyExtractor={(quote) => String(quote.id)}
      renderItem={({ item }) => <QuoteItem quote={item} />}
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.lg }]}
      ListHeaderComponent={
        quotes.length > 0 ? (
          <Text color="textSecondary">
            {`${formatNumber(quotes.length)} ${quotes.length === 1 ? 'citação' : 'citações'}. Toque numa para abrir o livro.`}
          </Text>
        ) : undefined
      }
      ListEmptyComponent={
        <Text color="textSecondary">
          Nenhuma citação ainda. Na página de um livro, toque em Adicionar anotação e escolha
          Citação para guardar um trecho.
        </Text>
      }
    />
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.md, gap: Spacing.md },
});
