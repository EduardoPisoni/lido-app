import { Stack, router, useLocalSearchParams } from 'expo-router';
import { Alert, StyleSheet, View } from 'react-native';

import { BookCover } from '@/components/book-cover';
import { Button, Card, Chip, ProgressBar, Screen, StatTile, Text } from '@/components/ui';
import { db } from '@/db/client';
import { getReadingDetail, removeReading, setFinishedOn, setReadingStatus, startReread } from '@/db/library';
import { toLocalDateString } from '@/db/dates';
import { useDbQuery } from '@/db/use-db-query';
import { FORMAT_LABEL, SHELVES, formatDate } from '@/lib/reading-status';
import { Spacing } from '@/theme';

const SOURCE_LABEL = {
  google: 'Google Books',
  openlibrary: 'Open Library',
  manual: 'Cadastro manual',
} as const;

export default function BookDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const readingId = Number(id);
  const book = useDbQuery((d) => getReadingDetail(d, readingId));

  if (!book) {
    return (
      <Screen title="Livro não encontrado">
        <Text color="textSecondary">Este livro foi removido da estante.</Text>
        <Button label="Voltar" variant="secondary" onPress={() => router.back()} />
      </Screen>
    );
  }

  const isAudio = book.format === 'audiobook';
  const meta = [
    book.totalPages ? `${book.totalPages} páginas` : null,
    book.format ? FORMAT_LABEL[book.format] : null,
    book.isbn ? `ISBN ${book.isbn}` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  const confirmRemove = () => {
    const extra = book.sessionCount
      ? ` As ${book.sessionCount} sessões registradas também serão apagadas e deixam de contar nas estatísticas.`
      : '';
    Alert.alert('Remover da estante?', `“${book.title}” sairá da sua estante.${extra}`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Remover',
        style: 'destructive',
        onPress: () => {
          router.back();
          removeReading(db, readingId);
        },
      },
    ]);
  };

  const reread = () => {
    const newId = startReread(db, book.bookId);
    router.replace({ pathname: '/livro/[id]', params: { id: String(newId) } });
  };

  return (
    <Screen title={book.title} subtitle={book.authors.join(', ') || undefined}>
      <Stack.Screen options={{ title: '' }} />
      <View style={styles.hero}>
        <BookCover uri={book.coverUrl} width={96} />
        <View style={styles.heroText}>
          {meta ? <Text color="textSecondary">{meta}</Text> : null}
          {book.genres.length ? (
            <Text variant="caption" color="textSecondary">
              {book.genres.join(' · ')}
            </Text>
          ) : null}
          <Text variant="caption" color="textSecondary">
            Dados: {SOURCE_LABEL[book.source]}
          </Text>
          {book.timesRead > 1 ? (
            <Text variant="caption" color="accentText">
              Lido {book.timesRead} vezes
            </Text>
          ) : null}
        </View>
      </View>

      <Card>
        <Text variant="caption" color="textSecondary">
          STATUS
        </Text>
        <View style={styles.chips}>
          {SHELVES.map((s) => (
            <Chip
              key={s.status}
              label={s.label}
              selected={book.status === s.status}
              onPress={() => setReadingStatus(db, readingId, s.status)}
            />
          ))}
        </View>
        {book.startedOn ? (
          <Text variant="caption" color="textSecondary">
            Começou em {formatDate(book.startedOn)}
          </Text>
        ) : null}
        {book.finishedOn ? (
          <Text variant="caption" color="textSecondary">
            {book.status === 'abandoned' ? 'Parou em' : 'Terminou em'} {formatDate(book.finishedOn)}
          </Text>
        ) : null}
        {book.status === 'read' && !book.finishedOn ? (
          <View style={styles.notice}>
            <Text variant="caption" color="textSecondary">
              Sem data de conclusão: este livro não conta em nenhum ano das estatísticas.
            </Text>
            <Button
              label="Terminei hoje"
              variant="secondary"
              onPress={() => setFinishedOn(db, readingId, toLocalDateString(new Date()))}
            />
          </View>
        ) : null}
      </Card>

      {book.status === 'reading' && book.totalPages && !isAudio ? (
        <Card>
          <Text variant="caption" color="textSecondary">
            PROGRESSO
          </Text>
          <ProgressBar value={book.currentPage / book.totalPages} />
          <Text variant="caption" color="textSecondary">
            Página {book.currentPage} de {book.totalPages} (
            {Math.round((book.currentPage / book.totalPages) * 100)}%)
          </Text>
        </Card>
      ) : null}

      {book.sessionCount > 0 ? (
        <View style={styles.stats}>
          <StatTile value={book.sessionCount} label={book.sessionCount === 1 ? 'sessão' : 'sessões'} />
          {isAudio ? null : <StatTile value={book.pagesRead} label="páginas lidas" />}
          {book.minutesRead > 0 ? (
            <StatTile value={formatMinutes(book.minutesRead)} label="de leitura" />
          ) : null}
        </View>
      ) : null}

      {book.status === 'read' ? <Button label="Começar releitura" variant="secondary" onPress={reread} /> : null}
      <Button label="Remover da estante" variant="secondary" onPress={confirmRemove} />
    </Screen>
  );
}

function formatMinutes(min: number) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h === 0) return `${m} min`;
  return m ? `${h} h ${m} min` : `${h} h`;
}

const styles = StyleSheet.create({
  hero: { flexDirection: 'row', gap: Spacing.md, alignItems: 'flex-start' },
  heroText: { flex: 1, gap: Spacing.xs },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  notice: { gap: Spacing.sm, marginTop: Spacing.xs },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.md },
});
