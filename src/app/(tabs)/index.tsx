import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { TodayGoal } from '@/components/book-goal-card';
import { BookCover, pageProgress } from '@/components/book-cover';
import { FlickeringFlame } from '@/components/flickering-flame';
import { QuoteItem } from '@/components/quote-item';
import {
  Button,
  Card,
  ProgressBar,
  Screen,
  StatTile,
  Text,
  type IconName,
} from '@/components/ui';
import { toLocalDateString } from '@/db/dates';
import { getQuoteOfTheDay } from '@/db/notes';
import {
  getCurrentReadings,
  getGoal,
  getRecentPace,
  getStreakStatus,
  getYearSummary,
  type CurrentReading,
} from '@/db/stats';
import { RECENT_DAYS, bookGoalPlan, booksBehindGoal, forecastFinish } from '@/db/stats-math';
import { useDbQuery } from '@/db/use-db-query';
import { formatAverage, formatBooks, formatNumber, formatPages } from '@/lib/format';
import { Radius, Spacing, useColors } from '@/theme';

export default function TodayScreen() {
  const year = new Date().getFullYear();
  const readings = useDbQuery((db) => getCurrentReadings(db));
  const { streak, readToday } = useDbQuery((db) => getStreakStatus(db));
  const summary = useDbQuery((db) => getYearSummary(db, year));
  const pace = useDbQuery((db) => getRecentPace(db));
  const goal = useDbQuery((db) => getGoal(db, year));
  const quote = useDbQuery((db) => getQuoteOfTheDay(db));

  // Começa no livro da sessão mais recente; a pessoa pode trocar na lista abaixo.
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const current = readings.find((r) => r.readingId === selectedId) ?? readings[0];

  return (
    <Screen title="Hoje" subtitle="Seu livro atual e a sequência de leitura">
      {current ? (
        <Card>
          <Text variant="caption" color="textSecondary">
            LENDO AGORA
          </Text>
          <CurrentBook reading={current} />
          <CurrentGoal reading={current} />
          {readings.length > 1 ? (
            <ReadingPicker
              readings={readings}
              selectedId={current.readingId}
              onSelect={setSelectedId}
            />
          ) : null}
          <Button
            label="Registrar leitura"
            icon="add"
            onPress={() =>
              router.push({ pathname: '/registrar', params: { leitura: current.readingId } })
            }
          />
        </Card>
      ) : (
        <EmptyReading />
      )}

      {streak > 0 && !readToday ? <StreakWarning streak={streak} /> : null}

      <View style={styles.row}>
        <StatTile
          wide
          value={streak}
          icon="flame-outline"
          label={streak === 1 ? 'dia seguido' : 'dias seguidos'}
        />
        {pace === null ? null : (
          <StatTile
            wide
            value={formatAverage(pace)}
            icon="book-outline"
            label="páginas por dia"
            description={`média dos últimos ${RECENT_DAYS} dias`}
          />
        )}
        {goal ? null : (
          <StatTile
            value={summary.booksRead}
            icon="library-outline"
            label={`livros lidos em ${year}`}
          />
        )}
      </View>

      {goal ? <GoalCard year={year} booksRead={summary.booksRead} target={goal.booksTarget} /> : null}

      {quote ? (
        <Card>
          <Text variant="caption" color="textSecondary">
            CITAÇÃO DO DIA
          </Text>
          <QuoteItem quote={quote} />
          <Button
            label="Ver todas as citações"
            variant="secondary"
            onPress={() => router.push('/citacoes')}
          />
        </Card>
      ) : null}
    </Screen>
  );
}

/** Capa, progresso e previsão do livro escolhido. Tocar abre a página do livro. */
function CurrentBook({ reading }: { reading: CurrentReading }) {
  // Audiobooks não registram página, então não há o que prever em páginas.
  const forecast =
    reading.format === 'audiobook' ? null : forecastFinish(reading, toLocalDateString(new Date()));
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint="Abre a página do livro"
      onPress={() =>
        router.push({ pathname: '/livro/[id]', params: { id: reading.readingId } })
      }
      style={({ pressed }) => [styles.book, pressed && { opacity: 0.8 }]}>
      <BookCover url={reading.coverUrl} size="large" progress={pageProgress(reading)} />
      <View style={styles.bookText}>
        <Text variant="heading">{reading.title}</Text>
        {reading.authors.length > 0 ? (
          <Text color="textSecondary">{reading.authors.join(', ')}</Text>
        ) : null}
        {reading.totalPages ? (
          <View style={styles.progress}>
            <ProgressBar value={reading.currentPage / reading.totalPages} />
            <Text variant="caption" color="textSecondary">
              {`Página ${formatNumber(reading.currentPage)} de ${formatNumber(reading.totalPages)}`}
            </Text>
          </View>
        ) : null}
        {forecast ? <Forecast remainingPages={forecast.remainingPages} days={forecast.days} /> : null}
      </View>
    </Pressable>
  );
}

/** Barra da meta de hoje do livro escolhido. Sem meta em páginas para hoje, não aparece. */
function CurrentGoal({ reading }: { reading: CurrentReading }) {
  const audiobook = reading.format === 'audiobook';
  const { todayTarget } = bookGoalPlan(
    { pagesPerDay: audiobook ? null : reading.goalPagesPerDay, days: reading.goalDays },
    {
      totalPages: audiobook ? null : reading.totalPages,
      currentPage: reading.currentPage,
      pagesToday: reading.pagesToday,
      startDay: reading.startedOn ?? reading.firstDay,
    },
    toLocalDateString(new Date()),
  );
  if (todayTarget === null) return null;
  return <TodayGoal pagesToday={reading.pagesToday} target={todayTarget} />;
}

/** Quanto falta: páginas numa linha e dias na outra, cada uma com seu ícone. */
function Forecast({ remainingPages, days }: { remainingPages: number; days: number | null }) {
  const lines: { icon: IconName; text: string }[] =
    remainingPages === 0
      ? [{ icon: 'document-text-outline', text: 'Você chegou à última página.' }]
      : [
          { icon: 'document-text-outline', text: `Faltam ${formatPages(remainingPages)}` },
          ...(days === null
            ? []
            : [
                {
                  icon: 'calendar-outline' as const,
                  text: `~${days === 1 ? '1 dia' : `${formatNumber(days)} dias`} no seu ritmo`,
                },
              ]),
        ];
  return (
    <View style={styles.forecast}>
      {lines.map((line) => (
        <ForecastLine key={line.icon} icon={line.icon} text={line.text} />
      ))}
    </View>
  );
}

function ForecastLine({ icon, text }: { icon: IconName; text: string }) {
  const colors = useColors();
  return (
    <View style={styles.forecastLine}>
      <Ionicons name={icon} size={16} color={colors.textSecondary} />
      <Text variant="caption" color="textSecondary" style={styles.forecastText}>
        {text}
      </Text>
    </View>
  );
}

/** Capas dos outros livros em leitura, para trocar o livro mostrado acima. */
function ReadingPicker({
  readings,
  selectedId,
  onSelect,
}: {
  readings: CurrentReading[];
  selectedId: number;
  onSelect: (readingId: number) => void;
}) {
  const colors = useColors();
  return (
    <View style={styles.picker}>
      <Text variant="caption" color="textSecondary">
        {`Você está lendo ${readings.length} livros`}
      </Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View accessibilityRole="radiogroup" style={styles.pickerRow}>
          {readings.map((r) => {
            const selected = r.readingId === selectedId;
            return (
              <Pressable
                key={r.readingId}
                accessibilityRole="radio"
                accessibilityLabel={r.title}
                aria-checked={selected}
                onPress={() => onSelect(r.readingId)}
                style={[
                  styles.pickerItem,
                  { borderColor: selected ? colors.primary : 'transparent' },
                ]}>
                <BookCover url={r.coverUrl} width={44} progress={pageProgress(r)} />
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

function EmptyReading() {
  return (
    <Card>
      <Text variant="caption" color="textSecondary">
        LENDO AGORA
      </Text>
      <Text color="textSecondary">
        Nenhum livro em leitura. Adicione um novo ou comece um da sua fila na Estante.
      </Text>
      <Button
        label="Adicionar livro"
        icon="add"
        onPress={() => router.push({ pathname: '/livro/buscar', params: { status: 'reading' } })}
      />
      <Button label="Ir para a Estante" variant="secondary" onPress={() => router.navigate('/estante')} />
    </Card>
  );
}

/** Aviso de que a sequência acaba se a pessoa não ler hoje. */
function StreakWarning({ streak }: { streak: number }) {
  const colors = useColors();
  return (
    <Card
      style={[
        styles.warning,
        {
          backgroundColor: colors.accentSoft,
          borderColor: colors.accent,
          boxShadow: `0 0 16px 2px ${colors.accentGlow}`,
        },
      ]}
      accessibilityRole="alert">
      <FlickeringFlame size={24} color={colors.accent} />
      <Text style={styles.warningText}>
        {`Leia hoje para manter sua sequência de ${streak === 1 ? '1 dia' : `${formatNumber(streak)} dias`}.`}
      </Text>
    </Card>
  );
}

function GoalCard({ year, booksRead, target }: { year: number; booksRead: number; target: number }) {
  const behind = booksBehindGoal(booksRead, target, toLocalDateString(new Date()));
  const status =
    booksRead >= target
      ? 'Meta alcançada!'
      : behind === 0
        ? 'No ritmo para a meta.'
        : `${formatBooks(behind)} abaixo do ritmo para a meta.`;
  return (
    <Card>
      <Text variant="heading">{`Meta de ${year}`}</Text>
      <ProgressBar goal value={booksRead / target} />
      <Text color="textSecondary">{`${formatNumber(booksRead)} de ${formatBooks(target)}`}</Text>
      <Text variant="caption" color={booksRead >= target ? 'accentText' : 'textSecondary'}>
        {status}
      </Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  book: { flexDirection: 'row', gap: Spacing.md },
  bookText: { flex: 1, gap: Spacing.xs },
  progress: { gap: Spacing.xs, marginVertical: Spacing.xs },
  picker: { gap: Spacing.xs },
  pickerRow: { flexDirection: 'row', gap: Spacing.sm },
  pickerItem: { borderWidth: 2, borderRadius: Radius.sm, padding: 2 },
  forecast: { gap: Spacing.xs },
  forecastLine: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
  forecastText: { flex: 1 },
  warning: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, borderWidth: 1 },
  warningText: { flex: 1 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.md },
});
