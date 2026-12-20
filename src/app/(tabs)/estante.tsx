import { router } from 'expo-router';
import { useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BookCover } from '@/components/book-cover';
import { Button, Card, ChipGroup, ProgressBar, ScreenHeader, Text } from '@/components/ui';
import { getShelfItems, type ShelfItem } from '@/db/books';
import { formatDateBr } from '@/db/dates';
import { FORMAT_LABELS } from '@/db/labels';
import type { ReadingStatus } from '@/db/schema';
import { getShelfCounts } from '@/db/stats';
import { useDbQuery } from '@/db/use-db-query';
import { Spacing, useColors } from '@/theme';

const SHELVES: { value: ReadingStatus; label: string; empty: string }[] = [
  { value: 'reading', label: 'Lendo', empty: 'Nenhum livro em leitura.' },
  { value: 'want_to_read', label: 'Quero ler', empty: 'Nenhum livro na fila.' },
  { value: 'read', label: 'Lidos', empty: 'Nenhum livro terminado ainda.' },
  { value: 'abandoned', label: 'Abandonados', empty: 'Nenhum livro abandonado.' },
];

export default function ShelfScreen() {
  const colors = useColors();
  const [status, setStatus] = useState<ReadingStatus>('reading');
  const counts = useDbQuery((db) => getShelfCounts(db));
  const items = useDbQuery((db) => getShelfItems(db, status));

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.background }}>
      <FlatList
        data={items}
        keyExtractor={(item) => String(item.readingId)}
        renderItem={({ item }) => <BookCard item={item} status={status} />}
        contentContainerStyle={styles.content}
        ListHeaderComponent={
          <View style={styles.header}>
            <ScreenHeader title="Estante" subtitle="Seus livros por status" />
            <Button
              label="Adicionar livro"
              onPress={() => router.push({ pathname: '/livro/buscar', params: { status } })}
            />
            <ChipGroup
              options={SHELVES.map((s) => ({
                value: s.value,
                label: `${s.label} (${counts[s.value]})`,
              }))}
              value={status}
              onChange={setStatus}
            />
          </View>
        }
        ListEmptyComponent={
          <Text color="textSecondary">{SHELVES.find((s) => s.value === status)?.empty}</Text>
        }
      />
    </SafeAreaView>
  );
}

function BookCard({ item, status }: { item: ShelfItem; status: ReadingStatus }) {
  const showProgress = status === 'reading' && item.totalPages !== null;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push({ pathname: '/livro/[id]', params: { id: item.readingId } })}
      style={({ pressed }) => pressed && { opacity: 0.8 }}>
      <Card style={styles.book}>
        {item.coverUrl ? <BookCover url={item.coverUrl} /> : null}
        <View style={styles.bookText}>
          <Text variant="heading">{item.title}</Text>
          {item.authors.length > 0 ? (
            <Text color="textSecondary">{item.authors.join(', ')}</Text>
          ) : null}
          {showProgress ? <ProgressBar value={item.currentPage / item.totalPages!} /> : null}
          <Text variant="caption" color="textSecondary">
            {bookDetails(item, status)}
          </Text>
        </View>
      </Card>
    </Pressable>
  );
}

function bookDetails(item: ShelfItem, status: ReadingStatus): string {
  const details = [FORMAT_LABELS[item.format]];
  if (item.totalPages !== null) {
    details.push(
      status === 'reading'
        ? `Página ${item.currentPage} de ${item.totalPages}`
        : `${item.totalPages} páginas`,
    );
  }
  if (item.finishedOn) {
    const verb = status === 'abandoned' ? 'Abandonado' : 'Terminado';
    details.push(`${verb} em ${formatDateBr(item.finishedOn)}`);
  }
  return details.join(' · ');
}

const styles = StyleSheet.create({
  content: { padding: Spacing.md, paddingBottom: 120, gap: Spacing.md },
  header: { gap: Spacing.md },
  book: { flexDirection: 'row', gap: Spacing.md },
  bookText: { flex: 1, gap: Spacing.sm },
});
