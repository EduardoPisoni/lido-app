import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';

import { ActionSheet, type SheetAction } from '@/components/action-sheet';
import { BookCover } from '@/components/book-cover';
import { STATUS_ICONS, StatusBadge, statusLabel } from '@/components/status-badge';
import {
  Button,
  Card,
  IconButton,
  ProgressBar,
  ScreenHeader,
  Text,
  type IconName,
} from '@/components/ui';
import { deleteReading, getShelfItems, setReadingStatus, type ShelfItem } from '@/db/books';
import { db } from '@/db/client';
import { formatDateBr } from '@/db/dates';
import { FORMAT_LABELS } from '@/db/labels';
import { READING_STATUSES, type ReadingStatus } from '@/db/schema';
import { getShelfCounts } from '@/db/stats';
import { useDbQuery } from '@/db/use-db-query';
import { deleteConfirmation, statusChangeWarning, type Confirmation } from '@/lib/reading-actions';
import {
  buildShelfRows,
  filterShelf,
  groupByFinishYear,
  SHELF_SORTS,
  sortShelf,
  SORT_LABELS,
  type ShelfRow,
  type ShelfSort,
} from '@/lib/shelf';
import { useStoredChoice } from '@/lib/stored-choice';
import { Radius, Spacing, Typography, useColors } from '@/theme';

type ShelfFilter = ReadingStatus | 'all';
type ShelfLayout = 'list' | 'grid';

/** "Todos" vem primeiro no seletor, separado dos status; "Lendo" é o padrão. */
const SHELVES: { value: ShelfFilter; label: string; empty: string }[] = [
  { value: 'all', label: 'Todos', empty: 'Sua estante está vazia.' },
  { value: 'reading', label: 'Lendo', empty: 'Nenhum livro em leitura.' },
  { value: 'want_to_read', label: 'Quero ler', empty: 'Nenhum livro na fila.' },
  { value: 'read', label: 'Lidos', empty: 'Nenhum livro terminado ainda.' },
  { value: 'abandoned', label: 'Abandonados', empty: 'Nenhum livro abandonado.' },
];

const LAYOUTS = ['list', 'grid'] as const;
/** Largura mínima de uma capa na grade; abaixo disso, a grade fica com 3 colunas. */
const MIN_GRID_ITEM = 110;

export default function ShelfScreen() {
  const colors = useColors();
  const { width: windowWidth } = useWindowDimensions();
  const [status, setStatus] = useState<ShelfFilter>('reading');
  const [query, setQuery] = useState('');
  const [layout, setLayout] = useStoredChoice<ShelfLayout>('lido.shelfLayout', LAYOUTS, 'list');
  const [sort, setSort] = useStoredChoice<ShelfSort>('lido.shelfSort', SHELF_SORTS, 'recent');
  const [sortOpen, setSortOpen] = useState(false);
  const [statusOpen, setStatusOpen] = useState(false);
  const [selected, setSelected] = useState<ShelfItem | null>(null);

  const counts = useDbQuery((db) => getShelfCounts(db));
  const items = useDbQuery((db) => getShelfItems(db, status === 'all' ? undefined : status));

  const grid = layout === 'grid';
  const available = windowWidth - Spacing.md * 2;
  const columns = grid
    ? Math.max(3, Math.floor((available + Spacing.md) / (MIN_GRID_ITEM + Spacing.md)))
    : 1;
  const gridItemWidth = (available - Spacing.md * (columns - 1)) / columns;

  const visible = sortShelf(filterShelf(items, query), sort);
  // Em "Lidos", na ordem por data, os livros ficam separados pelo ano em que terminaram.
  const groups =
    status === 'read' && sort === 'recent'
      ? groupByFinishYear(visible)
      : [{ title: null, items: visible }];
  const rows = buildShelfRows(groups, columns);
  const total = READING_STATUSES.reduce((sum, s) => sum + counts[s], 0);
  const countOf = (filter: ShelfFilter) => (filter === 'all' ? total : counts[filter]);
  const iconOf = (filter: ShelfFilter) => (filter === 'all' ? 'albums' : STATUS_ICONS[filter]);
  const colorOf = (filter: ShelfFilter) =>
    filter === 'all' ? colors.textSecondary : colors.status[filter];
  const current = SHELVES.find((s) => s.value === status)!;

  const renderRow = ({ item: row }: { item: ShelfRow }) => {
    if (row.kind === 'header') {
      return (
        <View accessibilityRole="header" style={styles.sectionHeader}>
          <Text variant="heading">{row.title}</Text>
          <Text variant="caption" color="textSecondary">
            {row.count === 1 ? '1 livro' : `${row.count} livros`}
          </Text>
        </View>
      );
    }
    if (!grid) {
      const [item] = row.items;
      return (
        <BookCard item={item} showStatus={status === 'all'} onLongPress={() => setSelected(item)} />
      );
    }
    return (
      <View style={styles.gridRow}>
        {row.items.map((item) => (
          <GridBook
            key={item.readingId}
            item={item}
            width={gridItemWidth}
            showStatus={status === 'all'}
            onLongPress={() => setSelected(item)}
          />
        ))}
      </View>
    );
  };

  const emptyMessage = query.trim()
    ? `Nenhum livro encontrado para "${query.trim()}".`
    : SHELVES.find((s) => s.value === status)?.empty;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <FlatList
        data={rows}
        keyExtractor={(row) => row.key}
        renderItem={renderRow}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        ListHeaderComponent={
          <View style={styles.header}>
            <ScreenHeader title="Estante" subtitle="Seus livros por status" />
            <Button
              label="Adicionar livro"
              onPress={() =>
                router.push({
                  pathname: '/livro/buscar',
                  params: status === 'all' ? {} : { status },
                })
              }
            />
            <View style={styles.toolbar}>
              <StatusSelect
                label={current.label}
                count={countOf(status)}
                icon={iconOf(status)}
                iconColor={colorOf(status)}
                onPress={() => setStatusOpen(true)}
              />
              <IconButton
                icon="swap-vertical"
                label={`Ordenar: ${SORT_LABELS[sort]}`}
                onPress={() => setSortOpen(true)}
              />
              <IconButton
                icon={grid ? 'list' : 'grid'}
                label={grid ? 'Ver em lista' : 'Ver em grade'}
                onPress={() => setLayout(grid ? 'list' : 'grid')}
              />
            </View>
            <SearchField value={query} onChangeText={setQuery} />
          </View>
        }
        ListEmptyComponent={<Text color="textSecondary">{emptyMessage}</Text>}
      />

      <ActionSheet
        visible={statusOpen}
        title="Mostrar"
        actions={SHELVES.map((s, i) => ({
          label: `${s.label} (${countOf(s.value)})`,
          icon: iconOf(s.value),
          iconColor: colorOf(s.value),
          selected: s.value === status,
          // Os status ficam num grupo à parte, abaixo de "Todos".
          separated: i === 1,
          onPress: () => {
            setStatus(s.value);
            setStatusOpen(false);
          },
        }))}
        onClose={() => setStatusOpen(false)}
      />
      <ActionSheet
        visible={sortOpen}
        title="Ordenar por"
        actions={SHELF_SORTS.map((option) => ({
          label: SORT_LABELS[option],
          selected: option === sort,
          onPress: () => {
            setSort(option);
            setSortOpen(false);
          },
        }))}
        onClose={() => setSortOpen(false)}
      />
      <QuickActions item={selected} onClose={() => setSelected(null)} />
    </View>
  );
}

/** Seletor de status: mostra só a opção escolhida e abre a lista ao tocar. */
function StatusSelect({
  label,
  count,
  icon,
  iconColor,
  onPress,
}: {
  label: string;
  count: number;
  icon: IconName;
  iconColor: string;
  onPress: () => void;
}) {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Mostrando: ${label}, ${count === 1 ? '1 livro' : `${count} livros`}`}
      accessibilityHint="Toque para escolher outro status"
      onPress={onPress}
      style={({ pressed }) => [
        styles.select,
        { backgroundColor: colors.surface, borderColor: colors.border },
        pressed && { opacity: 0.8 },
      ]}>
      <Ionicons name={icon} size={18} color={iconColor} />
      <Text variant="bodyStrong" numberOfLines={1} style={styles.selectLabel}>
        {label}
      </Text>
      <Text variant="caption" color="textSecondary">
        {count}
      </Text>
      <Ionicons name="chevron-down" size={18} color={colors.textSecondary} />
    </Pressable>
  );
}

function SearchField({
  value,
  onChangeText,
}: {
  value: string;
  onChangeText: (text: string) => void;
}) {
  const colors = useColors();
  return (
    <View style={[styles.search, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <Ionicons name="search" size={18} color={colors.textSecondary} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder="Buscar título ou autor"
        placeholderTextColor={colors.textSecondary}
        accessibilityLabel="Buscar na estante por título ou autor"
        returnKeyType="search"
        autoCorrect={false}
        style={[styles.searchInput, { color: colors.text }]}
      />
      {value ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Limpar busca"
          hitSlop={12}
          onPress={() => onChangeText('')}>
          <Ionicons name="close-circle" size={18} color={colors.textSecondary} />
        </Pressable>
      ) : null}
    </View>
  );
}

/** Toque abre o livro; tocar e segurar (ou a ação do leitor de tela) abre as ações rápidas. */
function bookPressProps(item: ShelfItem, onLongPress: () => void) {
  return {
    accessibilityRole: 'button' as const,
    accessibilityHint: 'Toque e segure para mais ações',
    accessibilityActions: [
      { name: 'activate' as const },
      { name: 'longpress' as const, label: 'Mais ações' },
    ],
    onAccessibilityAction: (event: { nativeEvent: { actionName: string } }) => {
      if (event.nativeEvent.actionName === 'longpress') onLongPress();
      else openBook(item);
    },
    onPress: () => openBook(item),
    onLongPress,
  };
}

function openBook(item: ShelfItem) {
  router.push({ pathname: '/livro/[id]', params: { id: item.readingId } });
}

function BookCard({
  item,
  showStatus,
  onLongPress,
}: {
  item: ShelfItem;
  showStatus: boolean;
  onLongPress: () => void;
}) {
  const showProgress = item.status === 'reading' && item.totalPages !== null;
  return (
    <Pressable
      {...bookPressProps(item, onLongPress)}
      style={({ pressed }) => pressed && { opacity: 0.8 }}>
      <Card style={styles.book}>
        <BookCover url={item.coverUrl} />
        <View style={styles.bookText}>
          <Text variant="heading">{item.title}</Text>
          {item.authors.length > 0 ? (
            <Text color="textSecondary">{item.authors.join(', ')}</Text>
          ) : null}
          {showStatus ? <StatusBadge status={item.status} /> : null}
          {showProgress ? <ProgressBar value={item.currentPage / item.totalPages!} /> : null}
          <Text variant="caption" color="textSecondary">
            {bookDetails(item)}
          </Text>
        </View>
      </Card>
    </Pressable>
  );
}

function GridBook({
  item,
  width,
  showStatus,
  onLongPress,
}: {
  item: ShelfItem;
  width: number;
  showStatus: boolean;
  onLongPress: () => void;
}) {
  const showProgress = item.status === 'reading' && item.totalPages !== null;
  const authors = item.authors.join(', ');
  return (
    <Pressable
      {...bookPressProps(item, onLongPress)}
      accessibilityLabel={[item.title, authors, statusLabel(item.status)]
        .filter(Boolean)
        .join(', ')}
      style={({ pressed }) => [{ width, gap: Spacing.xs }, pressed && { opacity: 0.8 }]}>
      <View>
        <BookCover url={item.coverUrl} width={width} />
        {showStatus ? <StatusBadge status={item.status} variant="dot" style={styles.dot} /> : null}
      </View>
      {showProgress ? <ProgressBar value={item.currentPage / item.totalPages!} /> : null}
      <Text variant="caption" numberOfLines={2} style={styles.gridTitle}>
        {item.title}
      </Text>
      {authors ? (
        <Text variant="caption" color="textSecondary" numberOfLines={1}>
          {authors}
        </Text>
      ) : null}
    </Pressable>
  );
}

function bookDetails(item: ShelfItem): string {
  const details = [FORMAT_LABELS[item.format]];
  if (item.totalPages !== null) {
    details.push(
      item.status === 'reading'
        ? `Página ${item.currentPage} de ${item.totalPages}`
        : `${item.totalPages} páginas`,
    );
  }
  if (item.finishedOn) {
    const verb = item.status === 'abandoned' ? 'Abandonado' : 'Terminado';
    details.push(`${verb} em ${formatDateBr(item.finishedOn)}`);
  }
  return details.join(' · ');
}

/** Rótulo da troca de status no menu, conforme o status de agora. */
function moveLabel(from: ReadingStatus, to: ReadingStatus): string {
  switch (to) {
    case 'reading':
      return from === 'want_to_read' ? 'Começar a ler' : 'Mover para Lendo';
    case 'want_to_read':
      return 'Mover para Quero ler';
    case 'read':
      return from === 'reading' ? 'Terminei hoje' : 'Marcar como lido';
    case 'abandoned':
      return from === 'reading' ? 'Abandonei hoje' : 'Marcar como abandonado';
  }
}

type PendingConfirmation = Confirmation & {
  confirmLabel: string;
  destructive?: boolean;
  run: () => void;
};

/**
 * Menu de ações rápidas de um livro: trocar o status ou excluir. Quando a ação
 * apaga algo, a confirmação aparece no próprio painel.
 */
function QuickActions({ item, onClose }: { item: ShelfItem | null; onClose: () => void }) {
  const colors = useColors();
  const [pending, setPending] = useState<PendingConfirmation | null>(null);
  // Guarda o último livro para o painel não ficar vazio enquanto some.
  const [shown, setShown] = useState(item);
  if (item && item !== shown) setShown(item);

  const close = () => {
    setPending(null);
    onClose();
  };

  if (pending) {
    return (
      <ActionSheet
        visible
        title={pending.title}
        message={pending.message}
        actions={[
          {
            label: pending.confirmLabel,
            icon: pending.destructive ? 'trash-outline' : undefined,
            destructive: pending.destructive,
            onPress: () => {
              pending.run();
              close();
            },
          },
        ]}
        onClose={close}
      />
    );
  }

  const actions: SheetAction[] = shown
    ? [
        ...READING_STATUSES.filter((next) => next !== shown.status).map((next) => ({
          label: moveLabel(shown.status, next),
          icon: STATUS_ICONS[next],
          iconColor: colors.status[next],
          onPress: () => {
            const run = () => setReadingStatus(db, shown, next);
            const warning = statusChangeWarning(shown, next);
            if (warning) setPending({ ...warning, confirmLabel: 'Mudar', run });
            else {
              run();
              close();
            }
          },
        })),
        {
          label: shown.readingCount > 1 ? 'Excluir esta leitura' : 'Excluir livro',
          icon: 'trash-outline',
          destructive: true,
          onPress: () =>
            setPending({
              ...deleteConfirmation(shown),
              confirmLabel: 'Excluir',
              destructive: true,
              run: () => deleteReading(db, shown),
            }),
        },
      ]
    : [];

  return (
    <ActionSheet
      visible={item !== null}
      title={shown?.title}
      message={shown?.authors.join(', ') || undefined}
      actions={actions}
      onClose={close}
    />
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.md, paddingBottom: 120, gap: Spacing.md },
  header: { gap: Spacing.md },
  toolbar: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  select: {
    flex: 1,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    borderWidth: 1,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.md,
  },
  selectLabel: { flex: 1 },
  search: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    borderWidth: 1,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.md,
  },
  searchInput: {
    flex: 1,
    fontFamily: Typography.body.fontFamily,
    fontSize: Typography.body.fontSize,
    paddingVertical: Spacing.sm,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginTop: Spacing.sm,
  },
  book: { flexDirection: 'row', gap: Spacing.md },
  bookText: { flex: 1, gap: Spacing.sm },
  gridRow: { flexDirection: 'row', gap: Spacing.md },
  gridTitle: { fontFamily: Typography.bodyStrong.fontFamily },
  dot: { position: 'absolute', top: Spacing.xs, right: Spacing.xs },
});
