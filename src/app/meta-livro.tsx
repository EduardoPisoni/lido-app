import { router } from 'expo-router';
import { useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BookCover, coverProgress } from '@/components/book-cover';
import { StatusBadge } from '@/components/status-badge';
import { Button, Card, Text, TextField } from '@/components/ui';
import { getReadingsWithGoal, getShelfItems } from '@/db/books';
import { useDbQuery } from '@/db/use-db-query';
import { filterShelf, sortShelf } from '@/lib/shelf';
import { Spacing } from '@/theme';

/** Escolha do livro para uma meta: só os que estão em leitura ou na fila. */
export default function PickGoalBookScreen() {
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const books = useDbQuery((db) => [
    ...sortShelf(getShelfItems(db, 'reading'), 'recent'),
    ...sortShelf(getShelfItems(db, 'want_to_read'), 'recent'),
  ]);
  const withGoal = useDbQuery((db) => new Set(getReadingsWithGoal(db).map((b) => b.readingId)));

  return (
    <FlatList
      data={filterShelf(books, query)}
      keyExtractor={(book) => String(book.readingId)}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.lg }]}
      ListHeaderComponent={
        books.length > 0 ? (
          <TextField
            label="Buscar por título ou autor"
            value={query}
            onChangeText={setQuery}
            autoCorrect={false}
          />
        ) : undefined
      }
      renderItem={({ item }) => (
        <Pressable
          accessibilityRole="button"
          // Troca esta tela pelo formulário: ao salvar, a pessoa volta para Metas.
          onPress={() =>
            router.replace({ pathname: '/livro/[id]/meta', params: { id: item.readingId } })
          }
          style={({ pressed }) => pressed && { opacity: 0.8 }}>
          <Card style={styles.book}>
            <BookCover url={item.coverUrl} color={item.coverColor} progress={coverProgress(item)} />
            <View style={styles.text}>
              <Text variant="bodyStrong">{item.title}</Text>
              {item.authors.length > 0 ? (
                <Text color="textSecondary">{item.authors.join(', ')}</Text>
              ) : null}
              <StatusBadge status={item.status} />
              {withGoal.has(item.readingId) ? (
                <Text variant="caption" color="accentText">
                  Já tem meta. Toque para editar.
                </Text>
              ) : null}
            </View>
          </Card>
        </Pressable>
      )}
      ListEmptyComponent={
        books.length > 0 ? (
          <Text color="textSecondary">{`Nenhum livro encontrado para "${query.trim()}".`}</Text>
        ) : (
          <View style={styles.empty}>
            <Text color="textSecondary">
              Nenhum livro em leitura ou na fila. Adicione um para criar a meta.
            </Text>
            <Button
              label="Adicionar livro"
              icon="book-outline"
              onPress={() =>
                router.replace({ pathname: '/livro/buscar', params: { status: 'reading' } })
              }
            />
          </View>
        )
      }
    />
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.md, gap: Spacing.md },
  book: { flexDirection: 'row', gap: Spacing.md },
  text: { flex: 1, gap: Spacing.xs },
  empty: { gap: Spacing.md },
});
