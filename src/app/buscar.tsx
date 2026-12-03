import Ionicons from '@expo/vector-icons/Ionicons';
import { Link, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BookCover } from '@/components/book-cover';
import { Button, Text, TextField } from '@/components/ui';
import { db } from '@/db/client';
import { addBookToShelf, findShelfMatches } from '@/db/library';
import type { ReadingStatus } from '@/db/schema';
import { useDbQuery } from '@/db/use-db-query';
import { parseIsbn, searchBooks, type BookSearchResult } from '@/lib/book-search';
import { STATUS_LABEL } from '@/lib/reading-status';
import { Radius, Spacing, useColors } from '@/theme';

/** Espera o usuário parar de digitar antes de buscar (economiza consultas). */
const DEBOUNCE_MS = 600;
const MIN_CHARS = 3;

const ADD_OPTIONS: { status: ReadingStatus; label: string }[] = [
  { status: 'want_to_read', label: 'Quero ler' },
  { status: 'reading', label: 'Lendo' },
  { status: 'read', label: 'Já li' },
];

type State =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'error' }
  | { kind: 'done'; query: string; results: BookSearchResult[]; source: 'google' | 'openlibrary' | null };

function isSearchable(q: string) {
  return q.length >= MIN_CHARS || parseIsbn(q) !== null;
}

export default function SearchBookScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const [state, setState] = useState<State>({ kind: 'idle' });
  const [expanded, setExpanded] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const searchable = isSearchable(query.trim());

  useEffect(() => {
    const q = query.trim();
    if (!isSearchable(q)) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      setState({ kind: 'loading' });
      setExpanded(null);
      searchBooks(q, controller.signal)
        .then((r) => setState({ kind: 'done', query: q, ...r }))
        .catch(() => {
          if (!controller.signal.aborted) setState({ kind: 'error' });
        });
    }, DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, attempt]);

  // Com o campo vazio (ou curto demais) a tela volta às instruções.
  const shown: State = searchable ? state : { kind: 'idle' };
  const results = shown.kind === 'done' ? shown.results : [];
  const onShelf = useDbQuery((d) => findShelfMatches(d, results));

  const manualHref = {
    pathname: '/cadastrar',
    params: parseIsbn(query) ? { isbn: parseIsbn(query) ?? '' } : { titulo: query.trim() },
  } as const;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.searchBox}>
        <TextField
          value={query}
          onChangeText={setQuery}
          placeholder="Título, autor ou ISBN"
          autoFocus
          autoCorrect={false}
          returnKeyType="search"
          clearButtonMode="while-editing"
          accessibilityLabel="Buscar livro por título, autor ou ISBN"
          onSubmitEditing={() => setAttempt((a) => a + 1)}
        />
      </View>

      <FlatList
        data={results}
        keyExtractor={(item) => item.key}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + Spacing.xl }]}
        ListHeaderComponent={
          <SearchStatus state={shown} onRetry={() => setAttempt((a) => a + 1)} />
        }
        renderItem={({ item }) => (
          <ResultRow
            item={item}
            readingId={onShelf.get(item.key) ?? null}
            expanded={expanded === item.key}
            onToggle={() => setExpanded((k) => (k === item.key ? null : item.key))}
          />
        )}
        ListFooterComponent={
          <View style={styles.footer}>
            <Text variant="caption" color="textSecondary" style={styles.center}>
              Não achou o livro?
            </Text>
            <Link href={manualHref} asChild>
              <Button label="Cadastrar manualmente" variant="secondary" />
            </Link>
          </View>
        }
      />
    </View>
  );
}

function SearchStatus({ state, onRetry }: { state: State; onRetry: () => void }) {
  const colors = useColors();
  switch (state.kind) {
    case 'idle':
      return (
        <Text color="textSecondary" style={styles.message}>
          Digite o título ou o ISBN (com ou sem hífens). A busca usa o Google Books e, se ele não
          responder, a Open Library.
        </Text>
      );
    case 'loading':
      return <ActivityIndicator color={colors.primary} style={styles.message} />;
    case 'error':
      return (
        <View style={[styles.message, styles.errorBox]}>
          <Text color="textSecondary">
            Não foi possível buscar agora. Verifique a conexão e tente de novo.
          </Text>
          <Button label="Tentar de novo" variant="secondary" onPress={onRetry} />
        </View>
      );
    case 'done':
      if (state.results.length === 0) {
        return (
          <Text color="textSecondary" style={styles.message}>
            Nenhum resultado para “{state.query}”.
          </Text>
        );
      }
      return (
        <Text variant="caption" color="textSecondary" style={styles.message}>
          {state.results.length} resultados ·{' '}
          {state.source === 'openlibrary' ? 'Open Library' : 'Google Books'}
        </Text>
      );
  }
}

function ResultRow({
  item,
  readingId,
  expanded,
  onToggle,
}: {
  item: BookSearchResult;
  readingId: number | null;
  expanded: boolean;
  onToggle: () => void;
}) {
  const colors = useColors();
  const meta = [item.year, item.totalPages ? `${item.totalPages} págs.` : null]
    .filter(Boolean)
    .join(' · ');

  const add = (status: ReadingStatus) => {
    addBookToShelf(
      db,
      {
        title: item.title,
        authors: item.authors,
        isbn: item.isbn,
        totalPages: item.totalPages,
        coverUrl: item.coverUrl,
        genres: item.genres,
        source: item.source,
        externalId: item.externalId,
      },
      status,
    );
  };

  return (
    <View style={[styles.result, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityHint={readingId ? 'Abre o livro na estante' : 'Mostra as opções para adicionar'}
        onPress={() =>
          readingId
            ? router.push({ pathname: '/livro/[id]', params: { id: String(readingId) } })
            : onToggle()
        }
        style={({ pressed }) => [styles.resultMain, pressed && { opacity: 0.7 }]}>
        <BookCover uri={item.coverUrl} width={48} />
        <View style={styles.resultText}>
          <Text variant="bodyStrong" numberOfLines={2}>
            {item.title}
          </Text>
          {item.authors.length ? (
            <Text variant="caption" color="textSecondary" numberOfLines={1}>
              {item.authors.join(', ')}
            </Text>
          ) : null}
          {meta ? (
            <Text variant="caption" color="textSecondary">
              {meta}
            </Text>
          ) : null}
        </View>
        {readingId ? (
          <View style={styles.badge}>
            <Ionicons name="checkmark-circle" size={18} color={colors.primary} />
            <Text variant="caption" color="primary">
              Na estante
            </Text>
          </View>
        ) : (
          <Ionicons
            name={expanded ? 'chevron-up' : 'add-circle-outline'}
            size={24}
            color={colors.primary}
          />
        )}
      </Pressable>
      {expanded && !readingId ? (
        <View style={styles.actions}>
          {ADD_OPTIONS.map((o) => (
            <Button
              key={o.status}
              label={o.label}
              variant={o.status === 'want_to_read' ? 'primary' : 'secondary'}
              style={styles.actionButton}
              accessibilityLabel={`Adicionar como ${STATUS_LABEL[o.status]}`}
              onPress={() => add(o.status)}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  searchBox: { paddingHorizontal: Spacing.md, paddingTop: Spacing.md, paddingBottom: Spacing.sm },
  list: { paddingHorizontal: Spacing.md, gap: Spacing.sm },
  message: { paddingVertical: Spacing.sm },
  errorBox: { gap: Spacing.md },
  center: { textAlign: 'center' },
  footer: { gap: Spacing.sm, marginTop: Spacing.lg },
  result: {
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    padding: Spacing.sm + 2,
    gap: Spacing.sm,
  },
  resultMain: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  resultText: { flex: 1, gap: 2 },
  badge: { alignItems: 'center', gap: 2 },
  actions: { flexDirection: 'row', gap: Spacing.sm },
  actionButton: { flex: 1, paddingHorizontal: Spacing.sm, paddingVertical: 10 },
});
