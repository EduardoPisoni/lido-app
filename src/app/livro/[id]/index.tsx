import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BookCover, coverProgress, grayscaleStyle } from '@/components/book-cover';
import { BookGoalCard } from '@/components/book-goal-card';
import { BookNotFound } from '@/components/book-not-found';
import { RevealScrollView } from '@/components/reveal';
import { Select } from '@/components/select';
import { SynopsisCard } from '@/components/synopsis';
import { StarRating } from '@/components/star-rating';
import { useStatusOptions } from '@/components/status-badge';
import {
  Button,
  Card,
  Description,
  Divider,
  ProgressBar,
  StatTile,
  StatValue,
  Text,
} from '@/components/ui';
import {
  deleteReading,
  getReadingDetails,
  setFinishedToday,
  setRating,
  setReadingStatus,
  startReread,
  type ReadingDetails,
} from '@/db/books';
import { db } from '@/db/client';
import { formatDateBr, formatPartialDate, toLocalDateString } from '@/db/dates';
import { FORMAT_LABELS, LOCATION_OPTIONS, OWNERSHIP_OPTIONS } from '@/db/labels';
import { getBookNotes } from '@/db/notes';
import type { CoverColor, Note } from '@/db/schema';
import { sessionDay, type ExistingSession } from '@/db/session-plan';
import { deleteSession, getReadingSessions } from '@/db/sessions';
import { getRecentPace } from '@/db/stats';
import { YEAR_DAYS } from '@/db/stats-math';
import { useDbQuery } from '@/db/use-db-query';
import { formatAverage, formatMinutes, formatNumber } from '@/lib/format';
import { genreLabel } from '@/lib/genres';
import { deleteConfirmation, statusChangeWarning } from '@/lib/reading-actions';
import { Radius, Spacing, useColors } from '@/theme';
import { COVER_COLORS } from '@/theme/cover-colors';

/** Sombra leve no texto sobre a capa, para ele não se perder nas partes claras. */
const textShadow = {
  textShadowColor: 'rgba(0, 0, 0, 0.5)',
  textShadowOffset: { width: 0, height: 1 },
  textShadowRadius: 4,
};

/** Sessões mostradas antes de "Ver todas". */
const RECENT_SESSIONS = 5;

export default function BookScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const book = useDbQuery((db) => getReadingDetails(db, Number(id)));
  const sessions = useDbQuery((db) => getReadingSessions(db, Number(id)));
  const statusOptions = useStatusOptions();
  // Guarda de qual leitura saiu a releitura, para um toque duplo não criar duas.
  const [rereadFrom, setRereadFrom] = useState<number | null>(null);

  if (!book) return <BookNotFound />;

  return (
    <RevealScrollView
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.lg }]}>
      <BookHero
        title={book.title}
        authors={book.authors}
        coverUrl={book.coverUrl}
        coverColor={book.coverColor}
        progress={coverProgress(book)}
      />

      <View style={styles.group}>
        <Text variant="caption" color="textSecondary">
          Status
        </Text>
        <Select
          label="Status"
          options={statusOptions}
          value={book.status}
          // Pergunta antes se a troca apagar uma data já salva.
          confirm={(next) => statusChangeWarning(book, next)}
          onChange={(next) => setReadingStatus(db, book, next)}
        />
      </View>

      <Card>
        {book.status === 'reading' && book.totalPages ? (
          <View style={styles.group}>
            <ProgressBar value={book.currentPage / book.totalPages} />
            <Text variant="caption" color="textSecondary">
              {'Página '}
              <Text variant="captionStrong">{formatNumber(book.currentPage)}</Text>
              {` de ${formatNumber(book.totalPages)}`}
            </Text>
          </View>
        ) : null}
        <DetailRow label="Formato" value={FORMAT_LABELS[book.format]} />
        {book.totalPages ? <DetailRow label="Páginas" value={String(book.totalPages)} /> : null}
        {book.isbn ? <DetailRow label="ISBN" value={book.isbn} /> : null}
        {book.genres.length > 0 ? (
          <DetailRow
            label="Gêneros"
            value={[...new Set(book.genres.map(genreLabel))].join(', ')}
          />
        ) : null}
        {book.ownership ? (
          <DetailRow
            label="Propriedade"
            value={OWNERSHIP_OPTIONS.find((o) => o.value === book.ownership)?.label ?? ''}
          />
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
            value={
              book.finishedOn
                ? formatPartialDate(book.finishedOn, book.finishedPrecision)
                : 'Sem data'
            }
          />
        ) : null}
        {book.status === 'read' ? (
          <View style={styles.group}>
            <Text variant="caption" color="textSecondary">
              Sua nota
            </Text>
            <StarRating
              value={book.rating}
              onChange={(rating) => setRating(db, book.readingId, rating)}
            />
          </View>
        ) : book.rating ? (
          <DetailRow label="Nota" value={`${book.rating} de 5`} />
        ) : null}
        {book.status === 'read' && !book.finishedOn ? (
          <>
            <Description>
              Sem a data de término, o livro não entra na contagem de lidos do ano. Você pode
              informar o dia, só o mês ou só o ano em Editar.
            </Description>
            <Button
              label="Terminei hoje"
              variant="secondary"
              icon="checkmark-done-outline"
              onPress={() => setFinishedToday(db, book.readingId)}
            />
          </>
        ) : null}
      </Card>

      <SynopsisCard key={book.bookId} book={book} />

      {/* Audiobooks não registram página, então não há o que prever. */}
      {book.status === 'want_to_read' && book.format !== 'audiobook' && book.totalPages ? (
        <ExpectationCard totalPages={book.totalPages} />
      ) : null}

      {book.status === 'want_to_read' || book.status === 'reading' ? (
        <BookGoalCard book={book} sessions={sessions} />
      ) : null}

      {book.sessionCount > 0 ? (
        <View style={styles.stats}>
          <StatTile
            value={book.sessionCount}
            icon="bookmark-outline"
            label={book.sessionCount === 1 ? 'sessão de leitura' : 'sessões de leitura'}
          />
          {book.pagesRead > 0 ? <StatTile
              value={book.pagesRead}
              icon="book-outline"
              label="páginas lidas"
            /> : null}
          {book.minutesRead > 0 ? (
            <StatTile
              value={formatMinutes(book.minutesRead)}
              icon="time-outline"
              label="de leitura"
            />
          ) : null}
        </View>
      ) : null}

      {sessions.length > 0 ? <SessionHistory sessions={sessions} /> : null}

      <NotesSection
        bookId={book.bookId}
        readingId={book.readingId}
        unread={book.status === 'want_to_read'}
      />

      <Divider />

      {book.status === 'reading' ? (
        <Button
          label="Registrar leitura"
          icon="add"
          onPress={() => router.push({ pathname: '/registrar', params: { leitura: id } })}
        />
      ) : null}
      <Button
        label="Editar"
        icon="create-outline"
        variant={book.status === 'reading' ? 'secondary' : 'primary'}
        onPress={() => router.push({ pathname: '/livro/[id]/editar', params: { id } })}
      />
      {book.status === 'read' ? (
        <Button
          label="Começar releitura"
          variant="secondary"
          icon="refresh-outline"
          disabled={rereadFrom === book.readingId}
          onPress={() => {
            setRereadFrom(book.readingId);
            router.replace({ pathname: '/livro/[id]', params: { id: startReread(db, book) } });
          }}
        />
      ) : null}
      <Button
        label={book.readingCount > 1 ? 'Excluir esta leitura' : 'Excluir livro'}
        variant="danger"
        icon="trash-outline"
        onPress={() => confirmDelete(book)}
      />
    </RevealScrollView>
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

/**
 * Topo da página: a capa desfocada ocupa toda a largura como fundo, com a capa
 * nítida, o título e o autor por cima. Um degradê escurece só a parte de baixo,
 * onde fica o texto branco, e deixa o fundo à mostra atrás da capa. Sem capa,
 * o fundo é a cor principal.
 */
function BookHero({
  title,
  authors,
  coverUrl,
  coverColor,
  progress,
}: {
  title: string;
  authors: string[];
  coverUrl: string | null;
  coverColor: CoverColor | null;
  progress: number | undefined;
}) {
  const colors = useColors();
  return (
    <View style={[
        styles.hero,
        { backgroundColor: coverColor ? COVER_COLORS[coverColor].hex : colors.primary },
      ]}>
      {coverUrl ? (
        <Image
          source={coverUrl}
          contentFit="cover"
          blurRadius={8}
          // O fundo acompanha a capa, para não ficar colorido atrás dela em cinza.
          style={[StyleSheet.absoluteFill, grayscaleStyle(progress)]}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        />
      ) : null}
      <View style={[StyleSheet.absoluteFill, styles.scrim]} />
      <BookCover url={coverUrl} color={coverColor} size="large" progress={progress} />
      <View accessibilityRole="header" style={styles.heroText}>
        <Text variant="title" style={styles.heroTitle}>
          {title}
        </Text>
        {authors.length > 0 ? (
          <Text style={styles.heroAuthors}>{authors.join(', ')}</Text>
        ) : null}
      </View>
    </View>
  );
}

/** Sessões desta leitura, da mais recente para a mais antiga. */
function SessionHistory({ sessions }: { sessions: ExistingSession[] }) {
  const [showAll, setShowAll] = useState(false);
  const newestFirst = [...sessions].reverse();
  const shown = showAll ? newestFirst : newestFirst.slice(0, RECENT_SESSIONS);
  const last = newestFirst[0];

  return (
    <Card>
      <Text variant="heading">Sessões</Text>
      {shown.map((session) => (
        <Text key={session.id} color="textSecondary">
          {describeSession(session)}
        </Text>
      ))}
      {sessions.length > RECENT_SESSIONS ? (
        <Button
          label={showAll ? 'Ver menos' : `Ver todas as ${sessions.length} sessões`}
          variant="secondary"
          onPress={() => setShowAll(!showAll)}
        />
      ) : null}
      {/* Só a última sai: as páginas de cada sessão dependem de onde a anterior parou. */}
      <Button
        label="Excluir última sessão"
        variant="dangerOutline"
        icon="trash-outline"
        onPress={() => confirmDeleteSession(last)}
      />
    </Card>
  );
}

/**
 * Quantos dias o livro levaria no ritmo do último ano. A média conta os dias sem
 * leitura, como a previsão de "Lendo agora", para não prometer mais do que a
 * pessoa costuma ler. Sem página lida no período, não aparece.
 */
function ExpectationCard({ totalPages }: { totalPages: number }) {
  const pace = useDbQuery((db) => getRecentPace(db, YEAR_DAYS));
  if (pace === null) return null;
  const days = Math.ceil(totalPages / pace);

  return (
    <Card>
      <Text variant="heading">Expectativa de leitura</Text>
      <View style={styles.expectation}>
        <View accessible style={styles.expectationItem}>
          <StatValue value={`~${formatNumber(days)}`} icon="calendar-outline" />
          <Text variant="caption" color="textSecondary">
            {days === 1 ? 'dia para ler' : 'dias para ler'}
          </Text>
        </View>
        <View accessible style={styles.expectationItem}>
          <StatValue value={formatAverage(pace)} icon="book-outline" />
          <Text variant="caption" color="textSecondary">
            páginas por dia
          </Text>
        </View>
      </View>
      <Description>
        Pela sua média do último ano, contando os dias sem leitura.
      </Description>
    </Card>
  );
}

/**
 * Anotações e citações do livro. Tocar numa delas abre para editar. Num livro
 * ainda não lido (`unread`) só aparece se já houver alguma, por exemplo de uma
 * leitura anterior.
 */
function NotesSection({
  bookId,
  readingId,
  unread,
}: {
  bookId: number;
  readingId: number;
  unread: boolean;
}) {
  const notes = useDbQuery((db) => getBookNotes(db, bookId));
  if (unread && notes.length === 0) return null;

  const openNote = (noteId?: number) =>
    router.push({
      pathname: '/livro/[id]/anotacao',
      params: noteId ? { id: readingId, nota: noteId } : { id: readingId },
    });

  return (
    <Card>
      <Text variant="heading">Anotações</Text>
      {notes.length === 0 ? (
        <Text color="textSecondary">
          Guarde ideias e trechos favoritos. Elas ficam com o livro, inclusive nas releituras.
        </Text>
      ) : (
        notes.map((note) => <NoteItem key={note.id} note={note} onPress={() => openNote(note.id)} />)
      )}
      <Button
        label="Adicionar anotação"
        variant="secondary"
        icon="chatbox-ellipses-outline"
        onPress={() => openNote()}
      />
    </Card>
  );
}

function NoteItem({ note, onPress }: { note: Note; onPress: () => void }) {
  const colors = useColors();
  const quote = note.kind === 'quote';
  const details = [quote ? 'Citação' : 'Anotação'];
  if (note.page !== null) details.push(`p. ${note.page}`);
  // created_at fica em UTC; a data mostrada é a do dia local.
  details.push(formatDateBr(toLocalDateString(new Date(note.createdAt))));

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint="Abre para editar"
      onPress={onPress}
      style={({ pressed }) => [
        styles.note,
        { borderLeftColor: quote ? colors.accent : colors.border },
        pressed && { opacity: 0.8 },
      ]}>
      <View style={styles.noteText}>
        <Text style={quote && styles.quote}>{quote ? `“${note.text}”` : note.text}</Text>
        <Text variant="caption" color="textSecondary">
          {details.join(' · ')}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
    </Pressable>
  );
}

function describeSession(session: ExistingSession): string {
  const details = [formatDateBr(sessionDay(session))];
  if (session.endPage !== null) {
    details.push(`da página ${session.startPage ?? 0} à ${session.endPage}`);
  }
  if (session.durationMin) details.push(formatMinutes(session.durationMin));
  const place =
    session.customLocation ?? LOCATION_OPTIONS.find((l) => l.value === session.location)?.label;
  if (place) details.push(place);
  return details.join(' · ');
}

function confirmDeleteSession(session: ExistingSession) {
  Alert.alert('Excluir a última sessão?', `${describeSession(session)}.`, [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Excluir', style: 'destructive', onPress: () => deleteSession(db, session.id) },
  ]);
}

function confirmDelete(book: ReadingDetails) {
  const { title, message } = deleteConfirmation(book);
  Alert.alert(title, message, [
    { text: 'Cancelar', style: 'cancel' },
    {
      text: 'Excluir',
      style: 'destructive',
      onPress: () => {
        router.dismissTo('/estante');
        deleteReading(db, book);
      },
    },
  ]);
}

const styles = StyleSheet.create({
  content: { padding: Spacing.md, gap: Spacing.md },
  // Ocupa a largura toda: anula o espaçamento da rolagem nas laterais e no topo.
  hero: {
    marginHorizontal: -Spacing.md,
    marginTop: -Spacing.md,
    alignItems: 'center',
    gap: Spacing.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.lg,
    overflow: 'hidden',
  },
  // Claro atrás da capa, escuro atrás do texto (o título começa por volta de 60% da altura).
  scrim: {
    backgroundImage:
      'linear-gradient(to bottom, rgba(0, 0, 0, 0.05) 0%, rgba(0, 0, 0, 0.2) 35%, rgba(0, 0, 0, 0.55) 60%, rgba(0, 0, 0, 0.7) 100%)',
  },
  heroText: { alignItems: 'center', gap: Spacing.xs },
  heroTitle: { color: '#FFFFFF', textAlign: 'center', ...textShadow },
  heroAuthors: { color: 'rgba(255, 255, 255, 0.9)', textAlign: 'center', ...textShadow },
  group: { gap: Spacing.xs },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.md },
  value: { flexShrink: 1, textAlign: 'right' },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.md },
  expectation: { flexDirection: 'row', gap: Spacing.md },
  expectationItem: { flex: 1, gap: Spacing.xs },
  note: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    borderLeftWidth: 3,
    borderRadius: Radius.sm / 2,
    paddingLeft: Spacing.md,
    paddingVertical: Spacing.xs,
  },
  noteText: { flex: 1, gap: Spacing.xs },
  quote: { fontStyle: 'italic' },
});
