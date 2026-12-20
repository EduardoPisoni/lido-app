import { router, useLocalSearchParams } from 'expo-router';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BookCover } from '@/components/book-cover';
import { BookNotFound } from '@/components/book-not-found';
import {
  Button,
  Card,
  ChipGroup,
  ProgressBar,
  ScreenHeader,
  StatTile,
  Text,
} from '@/components/ui';
import {
  datesForStatus,
  deleteReading,
  getReadingDetails,
  setFinishedToday,
  setReadingStatus,
  startReread,
  type ReadingDetails,
} from '@/db/books';
import { db } from '@/db/client';
import { formatDateBr } from '@/db/dates';
import { FORMAT_LABELS, STATUS_OPTIONS } from '@/db/labels';
import type { ReadingStatus } from '@/db/schema';
import { sessionDay, type ExistingSession } from '@/db/session-plan';
import { deleteSession, getReadingSessions } from '@/db/sessions';
import { useDbQuery } from '@/db/use-db-query';
import { Spacing } from '@/theme';

export default function BookScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const book = useDbQuery((db) => getReadingDetails(db, Number(id)));
  const lastSession = useDbQuery((db) => getReadingSessions(db, Number(id)).at(-1));

  if (!book) return <BookNotFound />;

  return (
    <ScrollView
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.lg }]}>
      {book.coverUrl ? <BookCover url={book.coverUrl} size="large" /> : null}
      <ScreenHeader title={book.title} subtitle={book.authors.join(', ') || undefined} />

      <View style={styles.group}>
        <Text variant="caption" color="textSecondary">
          Status
        </Text>
        <ChipGroup
          options={STATUS_OPTIONS}
          value={book.status}
          onChange={(next) => changeStatus(book, next)}
        />
      </View>

      <Card>
        {book.status === 'reading' && book.totalPages ? (
          <View style={styles.group}>
            <ProgressBar value={book.currentPage / book.totalPages} />
            <Text variant="caption" color="textSecondary">
              {`Página ${book.currentPage} de ${book.totalPages}`}
            </Text>
          </View>
        ) : null}
        <DetailRow label="Formato" value={FORMAT_LABELS[book.format]} />
        {book.totalPages ? <DetailRow label="Páginas" value={String(book.totalPages)} /> : null}
        {book.isbn ? <DetailRow label="ISBN" value={book.isbn} /> : null}
        {book.genres.length > 0 ? (
          <DetailRow label="Gêneros" value={book.genres.join(', ')} />
        ) : null}
        {book.timesRead > 1 ? (
          <DetailRow label="Lido" value={`${book.timesRead} vezes`} />
        ) : null}
        {book.startedOn ? (
          <DetailRow label="Começou em" value={formatDateBr(book.startedOn)} />
        ) : null}
        {book.status === 'read' || book.status === 'abandoned' ? (
          <DetailRow
            label={book.status === 'read' ? 'Terminou em' : 'Abandonou em'}
            value={book.finishedOn ? formatDateBr(book.finishedOn) : 'Sem data'}
          />
        ) : null}
        {book.rating ? <DetailRow label="Nota" value={`${book.rating} de 5`} /> : null}
        {book.status === 'read' && !book.finishedOn ? (
          <>
            <Text variant="caption" color="textSecondary">
              Sem a data de término, o livro não entra na contagem de lidos do ano. Você pode
              informá-la em Editar.
            </Text>
            <Button
              label="Terminei hoje"
              variant="secondary"
              onPress={() => setFinishedToday(db, book.readingId)}
            />
          </>
        ) : null}
      </Card>

      {book.sessionCount > 0 ? (
        <View style={styles.stats}>
          <StatTile
            value={book.sessionCount}
            label={book.sessionCount === 1 ? 'sessão de leitura' : 'sessões de leitura'}
          />
          {book.pagesRead > 0 ? <StatTile value={book.pagesRead} label="páginas lidas" /> : null}
          {book.minutesRead > 0 ? (
            <StatTile value={formatMinutes(book.minutesRead)} label="de leitura" />
          ) : null}
        </View>
      ) : null}

      {lastSession ? (
        <Card>
          <Text variant="heading">Última sessão</Text>
          <Text color="textSecondary">{describeSession(lastSession)}</Text>
          <Button
            label="Excluir última sessão"
            variant="secondary"
            onPress={() => confirmDeleteSession(lastSession)}
          />
        </Card>
      ) : null}

      {book.status === 'reading' ? (
        <Button
          label="Registrar leitura"
          onPress={() => router.push({ pathname: '/registrar', params: { leitura: id } })}
        />
      ) : null}
      <Button
        label="Editar"
        variant={book.status === 'reading' ? 'secondary' : 'primary'}
        onPress={() => router.push({ pathname: '/livro/[id]/editar', params: { id } })}
      />
      {book.status === 'read' ? (
        <Button
          label="Começar releitura"
          variant="secondary"
          onPress={() =>
            router.replace({ pathname: '/livro/[id]', params: { id: startReread(db, book) } })
          }
        />
      ) : null}
      <Button
        label={book.readingCount > 1 ? 'Excluir esta leitura' : 'Excluir livro'}
        variant="secondary"
        onPress={() => confirmDelete(book)}
      />
    </ScrollView>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text color="textSecondary">{label}</Text>
      <Text variant="bodyStrong" style={styles.value}>
        {value}
      </Text>
    </View>
  );
}

function formatMinutes(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest} min`;
  return rest === 0 ? `${hours}h` : `${hours}h ${rest}min`;
}

/** Troca o status na hora, mas pergunta antes se isso apagar uma data já salva. */
function changeStatus(book: ReadingDetails, next: ReadingStatus) {
  if (next === book.status) return;

  const dates = datesForStatus(book, next);
  const lost: string[] = [];
  if (book.startedOn && !dates.startedOn) lost.push(`início (${formatDateBr(book.startedOn)})`);
  if (book.finishedOn && !dates.finishedOn) {
    lost.push(`término (${formatDateBr(book.finishedOn)})`);
  }

  const apply = () => setReadingStatus(db, book, next);
  if (lost.length === 0) {
    apply();
    return;
  }
  const label = STATUS_OPTIONS.find((s) => s.value === next)?.label;
  Alert.alert(`Mudar para "${label}"?`, `Será apagada a data de ${lost.join(' e de ')}.`, [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Mudar', onPress: apply },
  ]);
}

function describeSession(session: ExistingSession): string {
  const details = [formatDateBr(sessionDay(session))];
  if (session.endPage !== null) {
    details.push(`da página ${session.startPage ?? 0} à ${session.endPage}`);
  }
  if (session.durationMin) details.push(formatMinutes(session.durationMin));
  return details.join(' · ');
}

function confirmDeleteSession(session: ExistingSession) {
  Alert.alert('Excluir a última sessão?', `${describeSession(session)}.`, [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Excluir', style: 'destructive', onPress: () => deleteSession(db, session.id) },
  ]);
}

function confirmDelete(book: ReadingDetails) {
  const reread = book.readingCount > 1;
  Alert.alert(
    reread ? 'Excluir esta leitura?' : `Excluir "${book.title}"?`,
    reread
      ? 'As sessões desta leitura serão apagadas, o que muda suas estatísticas. O livro e as outras leituras dele continuam.'
      : 'O livro e todas as sessões de leitura dele serão apagados. Isso também muda suas estatísticas.',
    [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: () => {
          router.dismissTo('/estante');
          deleteReading(db, book);
        },
      },
    ],
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.md, gap: Spacing.md },
  group: { gap: Spacing.xs },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.md },
  value: { flexShrink: 1, textAlign: 'right' },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.md },
});
