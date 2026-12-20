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
  getFinishedByMonth,
  getGoal,
  getReadingDays,
  getYearSummary,
} from '@/db/stats';
import { longestStreak, sumByMonth, sumByWeekday, type Metric } from '@/db/stats-math';
import { useDbQuery } from '@/db/use-db-query';
import { formatBooks, formatMetricShort, formatMinutes, formatNumber, formatPages } from '@/lib/format';
import { Spacing } from '@/theme';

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
  const today = toLocalDateString(new Date());
  const currentYear = Number(today.slice(0, 4));
  const [chosenYear, setChosenYear] = useState(currentYear);
  const [metric, setMetric] = useState<Metric>('pages');

  const years = useDbQuery((db) => getActiveYears(db, currentYear));
  // O ano escolhido pode sumir, por exemplo ao apagar todos os dados.
  const year = years.includes(chosenYear) ? chosenYear : currentYear;
  const summary = useDbQuery((db) => getYearSummary(db, year));
  const goal = useDbQuery((db) => getGoal(db, year));
  const daily = useDbQuery((db) => getDailyReading(db, year));
  const finishedByMonth = useDbQuery((db) => getFinishedByMonth(db, year));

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
        <StatTile value={summary.booksRead} label="livros lidos" />
        <StatTile value={formatNumber(summary.pagesRead)} label="páginas" />
        <StatTile value={formatNumber(Math.round(summary.minutesRead / 60))} label="horas" />
        <StatTile value={summary.daysRead} label="dias com leitura" />
      </View>

      {goal ? (
        <Card>
          <Text variant="heading">Meta do ano</Text>
          <ProgressBar value={summary.booksRead / goal.booksTarget} />
          <Text color="textSecondary">
            {`${formatNumber(summary.booksRead)} de ${formatBooks(goal.booksTarget)}`}
          </Text>
          {goal.pagesTarget ? (
            <>
              <ProgressBar value={summary.pagesRead / goal.pagesTarget} />
              <Text color="textSecondary">
                {`${formatNumber(summary.pagesRead)} de ${formatPages(goal.pagesTarget)}`}
              </Text>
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
            onPress={() => router.navigate('/ajustes')}
          />
        </Card>
      ) : null}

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
            />
          </Card>

          <Card>
            <Text variant="heading">
              {metric === 'pages' ? 'Páginas por mês' : 'Tempo por mês'}
            </Text>
            <ColumnChart key={`${year}-${metric}`} columns={months} />
          </Card>

          <Card>
            <Text variant="heading">
              {metric === 'pages' ? 'Páginas por dia da semana' : 'Tempo por dia da semana'}
            </Text>
            <ColumnChart key={`${year}-${metric}`} columns={weekdays} />
          </Card>
        </>
      ) : (
        <Text color="textSecondary">
          {`Nenhuma leitura registrada em ${year}. Os gráficos aparecem depois da primeira.`}
        </Text>
      )}

      <StreakCard />
    </Screen>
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
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.md },
  streaks: { flexDirection: 'row', gap: Spacing.md },
  streak: { flex: 1 },
});
