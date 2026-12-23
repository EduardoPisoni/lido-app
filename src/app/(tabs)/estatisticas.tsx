import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ColumnChart } from '@/components/column-chart';
import { ReadingHeatmap } from '@/components/reading-heatmap';
import { Button, Card, ChipGroup, ProgressBar, Screen, StatTile, Text } from '@/components/ui';
import { formatDateBr, toLocalDateString } from '@/db/dates';
import {
  getActiveYears,
  getCurrentStreak,
  getDailyReading,
  getEndedReadings,
  getFinishedSpans,
  getGenreSessions,
  getFinishedByMonth,
  getFinishedDays,
  getFinishedGenres,
  getGoal,
  getReadingDays,
  getSummaryBetween,
  getYearSummary,
  type YearSummary,
} from '@/db/stats';
import {
  abandonStats,
  type AbandonStats,
  genrePace,
  longestStreak,
  readingPace,
  sumByMonth,
  sumByWeekday,
  topGenres,
  type AbandonCount,
  type GenreCount,
  type GenrePace,
  type Metric,
} from '@/db/stats-math';
import { useDbQuery } from '@/db/use-db-query';
import { formatBooks, formatMetricShort, formatMinutes, formatNumber, formatPages } from '@/lib/format';
import { genreLabel } from '@/lib/genres';
import { Spacing, useColors } from '@/theme';

const WEEKDAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const WEEKDAY_NAMES = ['Domingos', 'Segundas', 'Terças', 'Quartas', 'Quintas', 'Sextas', 'Sábados'];
const MONTH_NAMES = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

const METRICS: { value: Metric; label: string }[] = [
  { value: 'pages', label: 'Páginas' },
  { value: 'minutes', label: 'Tempo' },
];

const formatMetric = (value: number, metric: Metric) =>
  metric === 'pages' ? formatPages(value) : formatMinutes(value);

export default function StatsScreen() {
  const colors = useColors();
  const today = toLocalDateString(new Date());
  const currentYear = Number(today.slice(0, 4));
  const [chosenYear, setChosenYear] = useState(currentYear);
  const [metric, setMetric] = useState<Metric>('pages');

  const years = useDbQuery((db) => getActiveYears(db, currentYear));
  // O ano escolhido pode sumir, por exemplo ao apagar todos os dados.
  const year = years.includes(chosenYear) ? chosenYear : currentYear;
  const summary = useDbQuery((db) => getYearSummary(db, year));
  // O resumo para compartilhar só é oferecido na virada do ano: em dezembro, o do
  // ano escolhido; em janeiro, sempre o do ano que acabou.
  const month = today.slice(5, 7);
  const reviewYear = month === '12' ? year : month === '01' ? currentYear - 1 : null;
  const hasReview = useDbQuery((db) => {
    if (reviewYear === null) return false;
    const { booksRead, daysRead } = getYearSummary(db, reviewYear);
    return booksRead > 0 || daysRead > 0;
  });
  // No ano atual, compara com o mesmo trecho do ano anterior (até o mesmo dia).
  const previousYear = year - 1;
  const previousUntil =
    year === currentYear ? `${previousYear}-${today.slice(5)}` : `${previousYear}-12-31`;
  const previous = useDbQuery((db) =>
    years.includes(previousYear)
      ? getSummaryBetween(db, `${previousYear}-01-01`, previousUntil)
      : null,
  );
  const genres = useDbQuery((db) => topGenres(getFinishedGenres(db, year), genreLabel));
  const pace = readingPace(summary);
  // Texto e cor da comparação de cada quadro: verde em alta, vermelho em queda.
  const versus = (now: number, before: number | undefined) =>
    before === undefined
      ? {}
      : {
          detail: formatDelta(now - before, previousYear),
          trend: now > before ? ('up' as const) : now < before ? ('down' as const) : undefined,
        };
  const goal = useDbQuery((db) => getGoal(db, year));
  const daily = useDbQuery((db) => getDailyReading(db, year));
  const finishedByMonth = useDbQuery((db) => getFinishedByMonth(db, year));
  const finishedDays = useDbQuery((db) => getFinishedDays(db, year));
  // Estas duas contam todos os anos.
  const genrePaces = useDbQuery((db) =>
    genrePace(getGenreSessions(db), getFinishedSpans(db), genreLabel),
  );
  const abandon = useDbQuery((db) => abandonStats(getEndedReadings(db), genreLabel));

  const months = sumByMonth(daily, metric).map((value, i) => ({
    label: MONTH_NAMES[i][0],
    value,
    shortValue: formatMetricShort(value, metric),
    description: `${MONTH_NAMES[i]}: ${formatMetric(value, metric)} · ${finishedByMonth[i]} ${
      finishedByMonth[i] === 1 ? 'livro terminado' : 'livros terminados'
    }`,
  }));
  const weekdays = sumByWeekday(daily, metric).map((value, i) => ({
    label: WEEKDAYS[i],
    value,
    shortValue: formatMetricShort(value, metric),
    description: `${WEEKDAY_NAMES[i]}: ${formatMetric(value, metric)} no ano`,
  }));

  return (
    <Screen title="Estatísticas" subtitle={`Seu ano de leitura em ${year}`}>
      {years.length > 1 ? (
        <ChipGroup
          options={years.map((y) => ({ value: String(y), label: String(y) }))}
          value={String(year)}
          onChange={(y) => setChosenYear(Number(y))}
        />
      ) : null}

      <View style={styles.grid}>
        <StatTile
          value={summary.booksRead}
          icon="library-outline"
          label="livros lidos"
          {...versus(summary.booksRead, previous?.booksRead)}
        />
        <StatTile
          value={formatNumber(summary.pagesRead)}
          icon="book-outline"
          label="páginas"
          {...versus(summary.pagesRead, previous?.pagesRead)}
        />
        <StatTile
          value={formatNumber(hours(summary))}
          icon="time-outline"
          label="horas"
          {...versus(hours(summary), previous ? hours(previous) : undefined)}
        />
        <StatTile
          value={summary.daysRead}
          icon="calendar-outline"
          label="dias com leitura"
          {...versus(summary.daysRead, previous?.daysRead)}
        />
      </View>
      {previous ? (
        <Text variant="caption" color="textSecondary">
          {year === currentYear
            ? `Comparado com ${previousYear} até ${formatDateBr(previousUntil)}, o mesmo trecho do ano.`
            : `Comparado com o ano de ${previousYear} inteiro.`}
        </Text>
      ) : null}

      {reviewYear !== null && hasReview ? (
        <Button
          label={`Resumo de ${reviewYear} para compartilhar`}
          icon="share-social-outline"
          style={{ boxShadow: `0 0 16px 2px ${colors.primaryGlow}` }}
          onPress={() => router.push({ pathname: '/resumo', params: { ano: reviewYear } })}
        />
      ) : null}

      <Divider />

      {goal ? (
        <Card>
          <Text variant="heading">Meta do ano</Text>
          <ProgressBar goal value={summary.booksRead / goal.booksTarget} />
          <Text color="textSecondary">
            {`${formatNumber(summary.booksRead)} de ${formatBooks(goal.booksTarget)}`}
          </Text>
          {summary.booksRead >= goal.booksTarget ? <GoalReached /> : null}
          {goal.pagesTarget ? (
            <>
              <ProgressBar goal value={summary.pagesRead / goal.pagesTarget} />
              <Text color="textSecondary">
                {`${formatNumber(summary.pagesRead)} de ${formatPages(goal.pagesTarget)}`}
              </Text>
              {summary.pagesRead >= goal.pagesTarget ? <GoalReached /> : null}
            </>
          ) : null}
        </Card>
      ) : year === currentYear ? (
        <Card>
          <Text variant="heading">Meta do ano</Text>
          <Text color="textSecondary">{`Você ainda não definiu uma meta para ${year}.`}</Text>
          <Button
            label="Definir meta"
            variant="secondary"
            icon="flag-outline"
            onPress={() => router.navigate('/ajustes')}
          />
        </Card>
      ) : null}

      {/* Conta todos os anos, mas fica aqui em cima pelo destaque. */}
      <StreakCard />

      {pace.pagesPerDay !== null || pace.minutesPerSession !== null ? (
        <PaceCard
          pagesPerDay={pace.pagesPerDay}
          pagesPerSession={pace.pagesPerSession}
          minutesPerSession={pace.minutesPerSession}
        />
      ) : null}

      {genres.length > 0 ? <GenresCard genres={genres} /> : null}

      {daily.length > 0 ? (
        <>
          <ChipGroup options={METRICS} value={metric} onChange={setMetric} />
          {metric === 'minutes' ? (
            <Text variant="caption" color="textSecondary">
              Leituras registradas sem minutos não entram no tempo.
            </Text>
          ) : null}

          <Card>
            <Text variant="heading">Mapa de calor</Text>
            <ReadingHeatmap
              key={year}
              year={year}
              lastDay={year === currentYear ? today : `${year}-12-31`}
              daily={daily}
              metric={metric}
              finished={finishedDays}
            />
          </Card>

          <Card>
            <Text variant="heading">
              {metric === 'pages' ? 'Páginas por mês' : 'Tempo por mês'}
            </Text>
            <ColumnChart
              key={`${year}-${metric}`}
              columns={months}
              // No ano atual, começa no mês atual; em anos passados, no maior.
              initialSelected={year === currentYear ? Number(today.slice(5, 7)) - 1 : undefined}
            />
          </Card>

          <Card>
            <Text variant="heading">
              {metric === 'pages' ? 'Páginas por dia da semana' : 'Tempo por dia da semana'}
            </Text>
            <ColumnChart
              key={`${year}-${metric}`}
              columns={weekdays}
              // Começa no dia da semana de hoje (0 = domingo, como as colunas).
              initialSelected={new Date().getDay()}
            />
          </Card>
        </>
      ) : (
        <Text color="textSecondary">
          {`Nenhuma leitura registrada em ${year}. Os gráficos aparecem depois da primeira.`}
        </Text>
      )}

      {/* Daqui para baixo, os cartões contam todos os anos, não só o escolhido. */}
      {genrePaces.length > 0 || abandon.overall.abandoned > 0 ? <Divider /> : null}

      {genrePaces.length > 0 ? <GenrePaceCard genres={genrePaces} /> : null}

      {abandon.overall.abandoned > 0 ? <AbandonCard {...abandon} /> : null}
    </Screen>
  );
}

/** Linha fina que separa partes da tela. */
function Divider() {
  const colors = useColors();
  return <View style={[styles.divider, { backgroundColor: colors.border }]} />;
}

function GoalReached() {
  return (
    <Text variant="caption" color="accentText">
      Meta alcançada!
    </Text>
  );
}

const hours = (summary: YearSummary) => Math.round(summary.minutesRead / 60);

/** "+3 vs. 2025", "−120 vs. 2025" ou "Igual a 2025". */
function formatDelta(delta: number, year: number): string {
  if (delta === 0) return `Igual a ${year}`;
  // Sinal de menos tipográfico, que o leitor de tela lê como "menos".
  const sign = delta > 0 ? '+' : '−';
  return `${sign}${formatNumber(Math.abs(delta))} vs. ${year}`;
}

/** Médias do ano: quanto a pessoa costuma ler por dia e por sessão. */
function PaceCard({
  pagesPerDay,
  pagesPerSession,
  minutesPerSession,
}: {
  pagesPerDay: number | null;
  pagesPerSession: number | null;
  minutesPerSession: number | null;
}) {
  // Uma medida por linha: valores como "1h 5min" não cabem lado a lado em números grandes.
  const items = [
    pagesPerDay !== null && {
      label: 'Páginas por dia de leitura',
      value: formatNumber(Math.round(pagesPerDay)),
    },
    pagesPerSession !== null && {
      label: 'Páginas por sessão',
      value: formatNumber(Math.round(pagesPerSession)),
    },
    minutesPerSession !== null && {
      label: 'Tempo por sessão',
      value: formatMinutes(Math.round(minutesPerSession)),
    },
  ].filter((item) => item !== false);

  return (
    <Card>
      <Text variant="heading">Ritmo anual</Text>
      {items.map((item) => (
        <View key={item.label} accessible style={styles.paceRow}>
          <Text color="textSecondary" style={styles.paceLabel}>
            {item.label}
          </Text>
          <Text variant="heading">{item.value}</Text>
        </View>
      ))}
      <Text variant="caption" color="textSecondary">
        Médias do ano. Os dias sem leitura não entram; audiobooks não contam nas páginas.
      </Text>
    </Card>
  );
}

/** Gêneros dos livros terminados no ano, do mais lido para o menos. */
function GenresCard({ genres }: { genres: GenreCount[] }) {
  const colors = useColors();
  const max = genres[0].count;
  return (
    <Card>
      <Text variant="heading">Gêneros mais lidos</Text>
      {genres.map(({ genre, count }) => (
        <View
          key={genre}
          accessible
          accessibilityLabel={`${genre}: ${formatBooks(count)}`}
          style={styles.genre}>
          <View style={styles.genreHeader}>
            <Text style={styles.genreName} numberOfLines={1}>
              {genre}
            </Text>
            <Text variant="caption" color="textSecondary">
              {formatBooks(count)}
            </Text>
          </View>
          <View style={[styles.genreTrack, { backgroundColor: colors.border }]}>
            <View
              style={[
                styles.genreBar,
                {
                  width: `${(count / max) * 100}%`,
                  // O mais lido fica em amarelo, como o maior valor nos gráficos.
                  backgroundColor: count === max ? colors.accent : colors.primary,
                },
              ]}
            />
          </View>
        </View>
      ))}
      <Text variant="caption" color="textSecondary">
        Um livro com mais de um gênero conta em cada um deles.
      </Text>
    </Card>
  );
}

const formatDays = (days: number) => `${formatNumber(days)} ${days === 1 ? 'dia' : 'dias'}`;

/** As medidas de um gênero que dá para calcular, na ordem em que aparecem. */
function genrePaceItems(g: GenrePace) {
  return [
    g.pagesPerSession !== null && {
      value: formatNumber(Math.round(g.pagesPerSession)),
      label: 'pág. por sessão',
      spoken: `${formatPages(Math.round(g.pagesPerSession))} por sessão`,
    },
    g.pagesPerDay !== null && {
      value: formatNumber(Math.round(g.pagesPerDay)),
      label: 'pág. por dia',
      spoken: `${formatPages(Math.round(g.pagesPerDay))} por dia de leitura`,
    },
    g.daysToFinish !== null && {
      value: formatDays(Math.round(g.daysToFinish)),
      label: 'para terminar',
      spoken: `${formatDays(Math.round(g.daysToFinish))} para terminar um livro`,
    },
  ].filter((item) => item !== false);
}

/**
 * Ritmo em cada um dos gêneros mais lidos. Como o abandono, conta todos os
 * anos: num ano só, cada gênero tem poucas sessões.
 */
function GenrePaceCard({ genres }: { genres: GenrePace[] }) {
  return (
    <Card>
      <Text variant="heading">Ritmo por gênero</Text>
      {genres.map((g) => {
        const items = genrePaceItems(g);
        return (
          <View
            key={g.genre}
            accessible
            accessibilityLabel={`${g.genre}: ${items.map((i) => i.spoken).join(', ')}`}
            style={styles.genre}>
            <Text variant="bodyStrong" numberOfLines={1}>
              {g.genre}
            </Text>
            <View style={styles.paceValues}>
              {items.map((item) => (
                <View key={item.label} style={styles.paceValue}>
                  <Text variant="heading">{item.value}</Text>
                  <Text variant="caption" color="textSecondary">
                    {item.label}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        );
      })}
      <Text variant="caption" color="textSecondary">
        Contando todos os anos, dos gêneros com mais sessões. O tempo para terminar é o do livro do
        meio, do início ao fim, contando os dias sem leitura. Audiobooks não contam nas páginas.
      </Text>
    </Card>
  );
}

const percent = (share: number) => `${Math.round(share * 100)}%`;

/** "2 de 6 · 33%": abandonados sobre terminados ou abandonados. */
const abandonRatio = ({ abandoned, ended, rate }: AbandonCount) =>
  `${formatNumber(abandoned)} de ${formatNumber(ended)} · ${percent(rate)}`;

/**
 * Livros abandonados, no geral e por gênero. Não depende do ano escolhido:
 * abandonos são poucos, e só no total dá para ver um padrão.
 */
function AbandonCard({ overall, genres }: AbandonStats) {
  const colors = useColors();

  return (
    <Card>
      <Text variant="heading">Livros abandonados</Text>
      <Text color="textSecondary">
        {`Você abandonou ${formatNumber(overall.abandoned)} de ${formatBooks(overall.ended)} (${percent(overall.rate)}).`}
        {overall.stopShare !== null
          ? ` Em média, parou em ${percent(overall.stopShare)} do livro.`
          : ''}
      </Text>
      {genres.map((g) => (
        <View
          key={g.genre}
          accessible
          accessibilityLabel={`${g.genre}: ${formatNumber(g.abandoned)} de ${formatBooks(g.ended)} abandonados, ${percent(g.rate)}${
            g.stopShare !== null ? `. Para em ${percent(g.stopShare)} do livro` : ''
          }`}
          style={styles.genre}>
          <View style={styles.genreHeader}>
            <Text style={styles.genreName} numberOfLines={1}>
              {g.genre}
            </Text>
            <Text variant="caption" color="textSecondary">
              {abandonRatio(g)}
            </Text>
          </View>
          <View style={[styles.genreTrack, { backgroundColor: colors.border }]}>
            <View
              style={[
                styles.genreBar,
                { width: `${g.rate * 100}%`, backgroundColor: colors.status.abandoned },
              ]}
            />
          </View>
          {g.stopShare !== null ? (
            <Text variant="caption" color="textSecondary">
              {`Para em ${percent(g.stopShare)} do livro, em média`}
            </Text>
          ) : null}
        </View>
      ))}
      <Text variant="caption" color="textSecondary">
        {genres.length > 0
          ? 'Contando todos os anos. A porcentagem é sobre os livros terminados ou abandonados de cada gênero; um livro com mais de um gênero conta em cada um deles.'
          : 'Contando todos os anos. Os livros abandonados não têm gênero cadastrado.'}
      </Text>
    </Card>
  );
}

/** Sequências de dias com leitura. Não dependem do ano escolhido. */
function StreakCard() {
  const current = useDbQuery((db) => getCurrentStreak(db));
  const days = useDbQuery((db) => getReadingDays(db));
  const longest = longestStreak(days);
  if (!longest) return null;

  return (
    <Card>
      <Text variant="heading">Dias seguidos de leitura</Text>
      <View style={styles.streaks}>
        <View style={styles.streak}>
          <Text variant="number">{current}</Text>
          <Text variant="caption" color="textSecondary">
            sequência atual
          </Text>
        </View>
        <View style={styles.streak}>
          <Text variant="number">{longest.length}</Text>
          <Text variant="caption" color="textSecondary">
            maior sequência
          </Text>
        </View>
      </View>
      <Text variant="caption" color="textSecondary">
        {longest.length === 1
          ? `A maior foi em ${formatDateBr(longest.end)}, contando todos os anos.`
          : `A maior foi de ${formatDateBr(longest.start)} a ${formatDateBr(longest.end)}, contando todos os anos.`}
      </Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  divider: { height: 1, marginVertical: Spacing.sm },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.md },
  streaks: { flexDirection: 'row', gap: Spacing.md },
  streak: { flex: 1 },
  paceRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  paceLabel: { flex: 1 },
  genre: { gap: Spacing.xs },
  paceValues: { flexDirection: 'row', gap: Spacing.md },
  paceValue: { flex: 1 },
  genreHeader: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.md },
  genreName: { flex: 1 },
  genreTrack: { height: 8, borderRadius: 4, overflow: 'hidden' },
  genreBar: { height: '100%', borderRadius: 4 },
});
