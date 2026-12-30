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
import { BookCover, coverProgress, coverShowsProgress } from '@/components/book-cover';
import { Select } from '@/components/select';
import { Stars } from '@/components/star-rating';
import { STATUS_ICONS, StatusBadge, statusLabel } from '@/components/status-badge';
import {
  Button,
  Card,
  IconButton,
  ProgressBar,
  ScreenHeader,
  Text,
} from '@/components/ui';
import { deleteReading, getShelfItems, setReadingStatus, type ShelfItem } from '@/db/books';
import { db } from '@/db/client';
import { formatPartialDate } from '@/db/dates';
import { FORMAT_LABELS } from '@/db/labels';
import { READING_STATUSES, type ReadingStatus } from '@/db/schema';
import { getShelfCounts } from '@/db/stats';
import { useDbQuery } from '@/db/use-db-query';
import { deleteConfirmation, statusChangeWarning, type Confirmation } from '@/lib/reading-actions';
import {
  buildShelfRows,
  filterShelf,
  groupByFinishYear,
  groupByStatusAndYear,
  SHELF_SORTS,
  sortShelf,
  SORT_LABELS,
  type ShelfRow,
  type ShelfSort,
} from '@/lib/shelf';
import { formatNumber } from '@/lib/format';
import { useStoredChoice } from '@/lib/stored-choice';
import { Radius, Spacing, Typography, useColors } from '@/theme';

type ShelfFilter = ReadingStatus | 'all';
type ShelfLayout = 'list' | 'grid';

/**
 * "Todos" vem primeiro no seletor, separado dos status, e é o padrão. Os status seguem a
 * ordem em que aparecem em "Todos" (`groupByStatusAndYear`).
 */
const SHELVES: { value: ShelfFilter; label: string; empty: string }[] = [
  { value: 'all', label: 'Todos', empty: 'Sua estante está vazia.' },
  { value: 'reading', label: 'Lendo', empty: 'Nenhum livro em leitura.' },
  { value: 'read', label: 'Lidos', empty: 'Nenhum livro terminado ainda.' },
  { value: 'abandoned', label: 'Abandonados', empty: 'Nenhum livro abandonado.' },
  { value: 'want_to_read', label: 'Quero ler', empty: 'Nenhum livro na fila.' },
];

const LAYOUTS = ['list', 'grid'] as const;
const YEAR_GROUPS = ['on', 'off'] as const;
/** Largura mínima de uma capa na grade; abaixo disso, a grade fica com 3 colunas. */
const MIN_GRID_ITEM = 110;

export default function ShelfScreen() {
  const colors = useColors();
  const { width: windowWidth } = useWindowDimensions();
  const [status, setStatus] = useState<ShelfFilter>('all');
  const [query, setQuery] = useState('');
  const [layout, setLayout] = useStoredChoice<ShelfLayout>('lido.shelfLayout', LAYOUTS, 'grid');
  const [sort, setSort] = useStoredChoice<ShelfSort>('lido.shelfSort', SHELF_SORTS, 'recent');
  const [yearGroups, setYearGroups] = useStoredChoice('lido.shelfYearGroups', YEAR_GROUPS, 'off');
  const [sortOpen, setSortOpen] = useState(false);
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
  // Na ordem por data, "Todos" e "Lidos" podem ficar separados pelo ano em que os livros terminaram.
  const canGroup = sort === 'recent' && (status === 'all' || status === 'read');
  const grouped = yearGroups === 'on';
  const yearly = status === 'all' ? groupByStatusAndYear(visible) : groupByFinishYear(visible);
  // Desligar o separador tira só os títulos: os livros continuam na mesma ordem.
  const groups = !canGroup
    ? [{ title: null, items: visible }]
    : grouped
      ? yearly
      : [{ title: null, items: yearly.flatMap((group) => group.items) }];
  const rows = buildShelfRows(groups, columns);
  const total = READING_STATUSES.reduce((sum, s) => sum + counts[s], 0);
  const countOf = (filter: ShelfFilter) => (filter === 'all' ? total : counts[filter]);
  const iconOf = (filter: ShelfFilter) => (filter === 'all' ? 'albums' : STATUS_ICONS[filter]);
  const colorOf = (filter: ShelfFilter) =>
    filter === 'all' ? colors.textSecondary : colors.status[filter];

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
        <BookCard item={item} onLongPress={() => setSelected(item)} />
      );
    }
    return (
      <View style={styles.gridRow}>
        {row.items.map((item) => (
          <GridBook
            key={item.readingId}
            item={item}
            width={gridItemWidth}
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
            <ScreenHeader title="Estante" />
            <Button
              label="Adicionar livro"
              icon="book-outline"
              onPress={() =>
                router.push({
                  pathname: '/livro/buscar',
                  params: status === 'all' ? {} : { status },
                })
              }
            />
            <View style={styles.toolbar}>
              <Select
                label="Mostrar"
                options={SHELVES.map((s, i) => ({
                  value: s.value,
                  label: s.label,
                  count: countOf(s.value),
                  icon: iconOf(s.value),
                  iconColor: colorOf(s.value),
                  // Os status ficam num grupo à parte, abaixo de "Todos".
                  separated: i === 1,
                }))}
                value={status}
                onChange={setStatus}
                style={styles.select}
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
        visible={sortOpen}
        title="Ordenar por"
        actions={[
          ...SHELF_SORTS.map((option) => ({
            label: SORT_LABELS[option],
            selected: option === sort,
            onPress: () => {
              setSort(option);
              setSortOpen(false);
            },
          })),
          // Só aparece onde há separador para ligar ou desligar.
          ...(canGroup
            ? [
                {
                  label: 'Separar por ano',
                  icon: 'calendar-outline' as const,
                  selected: grouped,
                  separated: true,
                  onPress: () => {
                    setYearGroups(grouped ? 'off' : 'on');
                    setSortOpen(false);
                  },
                },
              ]
            : []),
        ]}
        onClose={() => setSortOpen(false)}
      />
      <QuickActions item={selected} onClose={() => setSelected(null)} />
    </View>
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

/** A barra só aparece onde a cor da capa não mostra o progresso. */
function showsProgressBar(item: ShelfItem): boolean {
  return coverProgress(item) !== undefined && !coverShowsProgress(item.coverUrl);
}

/** Abaixo da capa ou do status: as estrelas dos lidos com nota ou o progresso dos que estão em leitura. */
function ShelfMeter({ item }: { item: ShelfItem }) {
  if (item.status === 'read' && item.rating) return <Stars value={item.rating} />;
  if (!showsProgressBar(item)) return null;
  return <ProgressBar still value={item.currentPage / item.totalPages!} />;
}

/**
 * O selo do status aparece sempre, mesmo filtrando por um status só: assim a
 * capa e o card ficam iguais em todas as abas e o status continua visível.
 */
function BookCard({ item, onLongPress }: { item: ShelfItem; onLongPress: () => void }) {
  return (
    <Pressable
      {...bookPressProps(item, onLongPress)}
      style={({ pressed }) => pressed && { opacity: 0.8 }}>
      <Card style={styles.book}>
        <BookCover url={item.coverUrl} color={item.coverColor} progress={coverProgress(item)} />
        <View style={styles.bookText}>
          <Text variant="heading">{item.title}</Text>
          {item.authors.length > 0 ? (
            <Text color="textSecondary">{item.authors.join(', ')}</Text>
          ) : null}
          <StatusBadge status={item.status} />
          <ShelfMeter item={item} />
          <BookDetails item={item} />
        </View>
      </Card>
    </Pressable>
  );
}

function GridBook({
  item,
  width,
  onLongPress,
}: {
  item: ShelfItem;
  width: number;
  onLongPress: () => void;
}) {
  const progress = coverProgress(item);
  const authors = item.authors.join(', ');
  return (
    <Pressable
      {...bookPressProps(item, onLongPress)}
      accessibilityLabel={[
        item.title,
        authors,
        statusLabel(item.status),
        progress !== undefined && `${Math.round(progress * 100)}% lido`,
        item.status === 'read' && item.rating && `nota ${item.rating} de 5`,
      ]
        .filter(Boolean)
        .join(', ')}
      style={({ pressed }) => [{ width, gap: Spacing.xs }, pressed && { opacity: 0.8 }]}>
      {/* Recorta o triângulo do status no arredondamento da capa. */}
      <View style={styles.coverClip}>
        <BookCover url={item.coverUrl} color={item.coverColor} width={width} progress={coverProgress(item)} />
        <StatusBadge status={item.status} variant="corner" />
      </View>
      <ShelfMeter item={item} />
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

/** "Físico · Página 120 de 300", com a página atual em negrito e mais escura. */
function BookDetails({ item }: { item: ShelfItem }) {
  const verb = item.status === 'abandoned' ? 'Abandonado' : 'Terminado';
  return (
    <Text variant="caption" color="textSecondary">
      {FORMAT_LABELS[item.format]}
      {item.totalPages === null ? null : item.status === 'reading' ? (
        <>
          {' · Página '}
          <Text variant="captionStrong">{formatNumber(item.currentPage)}</Text>
          {` de ${formatNumber(item.totalPages)}`}
        </>
      ) : (
        ` · ${formatNumber(item.totalPages)} páginas`
      )}
      {item.finishedOn ? ` · ${verb} em ${formatPartialDate(item.finishedOn, item.finishedPrecision)}` : null}
    </Text>
  );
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
  select: { flex: 1 },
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
  coverClip: { borderRadius: Radius.sm / 2, overflow: 'hidden' },
});
