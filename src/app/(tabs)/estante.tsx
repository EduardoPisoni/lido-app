import Ionicons from '@expo/vector-icons/Ionicons';
import { Link } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { BookCover } from '@/components/book-cover';
import { Button, Card, Chip, ProgressBar, Screen, Text } from '@/components/ui';
import { getShelf, type ShelfItem } from '@/db/library';
import type { ReadingStatus } from '@/db/schema';
import { getShelfCounts } from '@/db/stats';
import { useDbQuery } from '@/db/use-db-query';
import { SHELVES, formatDate } from '@/lib/reading-status';
import { Spacing, useColors } from '@/theme';

const EMPTY_MESSAGE: Record<ReadingStatus, string> = {
  reading: 'Nenhum livro em leitura agora.',
  want_to_read: 'Sua lista de "quero ler" está vazia.',
  read: 'Nenhum livro lido ainda.',
  abandoned: 'Nenhum livro abandonado. Bom sinal!',
};

export default function ShelfScreen() {
  const colors = useColors();
  const [status, setStatus] = useState<ReadingStatus>('reading');
  const counts = useDbQuery((db) => getShelfCounts(db));
  const items = useDbQuery((db) => getShelf(db, status));

  return (
    <Screen
      title="Estante"
      subtitle="Seus livros por status"
      action={
        <Link href="/buscar" asChild>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Adicionar livro"
            hitSlop={8}
            style={({ pressed }) => [
              styles.addButton,
              { backgroundColor: colors.surface, borderColor: colors.border },
              pressed && { opacity: 0.7 },
            ]}>
            <Ionicons name="search" size={20} color={colors.primary} />
          </Pressable>
        </Link>
      }>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chips}
        style={styles.chipsScroll}>
        {SHELVES.map((shelf) => (
          <Chip
            key={shelf.status}
            label={`${shelf.label} · ${counts[shelf.status]}`}
            selected={status === shelf.status}
            onPress={() => setStatus(shelf.status)}
          />
        ))}
      </ScrollView>

      {items.length === 0 ? (
        <Card style={styles.empty}>
          <Text color="textSecondary">{EMPTY_MESSAGE[status]}</Text>
          <Link href="/buscar" asChild>
            <Button label="Adicionar livro" />
          </Link>
        </Card>
      ) : (
        <Card style={styles.list}>
          {items.map((item, i) => (
            <ShelfRow key={item.readingId} item={item} status={status} first={i === 0} />
          ))}
        </Card>
      )}
    </Screen>
  );
}

function ShelfRow({ item, status, first }: { item: ShelfItem; status: ReadingStatus; first: boolean }) {
  const colors = useColors();
  const showProgress = status === 'reading' && item.totalPages;

  let detail: string | null = null;
  if (status === 'read') {
    detail = item.finishedOn ? `Terminado em ${formatDate(item.finishedOn)}` : 'Sem data de conclusão';
  } else if (status === 'abandoned') {
    detail = item.finishedOn ? `Parou em ${formatDate(item.finishedOn)}` : null;
  } else if (status === 'want_to_read' && item.totalPages) {
    detail = `${item.totalPages} páginas`;
  }

  return (
    <Link href={{ pathname: '/livro/[id]', params: { id: String(item.readingId) } }} asChild>
      <Pressable
        accessibilityRole="button"
        style={({ pressed }) => [
          styles.row,
          !first && { borderTopColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth },
          pressed && { opacity: 0.7 },
        ]}>
        <BookCover uri={item.coverUrl} width={44} />
        <View style={styles.rowText}>
          <Text variant="bodyStrong" numberOfLines={2}>
            {item.title}
          </Text>
          {item.authors.length ? (
            <Text variant="caption" color="textSecondary" numberOfLines={1}>
              {item.authors.join(', ')}
            </Text>
          ) : null}
          {showProgress ? (
            <View style={styles.progress}>
              <ProgressBar value={item.currentPage / (item.totalPages ?? 1)} />
              <Text variant="caption" color="textSecondary">
                Página {item.currentPage} de {item.totalPages}
              </Text>
            </View>
          ) : detail ? (
            <Text variant="caption" color="textSecondary">
              {detail}
            </Text>
          ) : null}
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  addButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  chipsScroll: { marginHorizontal: -Spacing.md, flexGrow: 0 },
  chips: { gap: Spacing.sm, paddingHorizontal: Spacing.md },
  empty: { gap: Spacing.md },
  list: { paddingVertical: Spacing.xs, gap: 0 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.sm + 2,
  },
  rowText: { flex: 1, gap: 2 },
  progress: { gap: Spacing.xs, marginTop: Spacing.xs },
});
