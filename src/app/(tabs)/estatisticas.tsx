import { StyleSheet, View } from 'react-native';

import { Card, ProgressBar, Screen, StatTile, Text } from '@/components/ui';
import { getGoal, getPagesByWeekday, getYearSummary } from '@/db/stats';
import { useDbQuery } from '@/db/use-db-query';
import { Radius, Spacing, useColors } from '@/theme';

const WEEKDAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const WEEKDAYS_PLURAL = ['domingos', 'segundas', 'terças', 'quartas', 'quintas', 'sextas', 'sábados'];

const numberFormat = new Intl.NumberFormat('pt-BR');

export default function StatsScreen() {
  const colors = useColors();
  const year = new Date().getFullYear();
  const summary = useDbQuery((db) => getYearSummary(db, year));
  const goal = useDbQuery((db) => getGoal(db, year));
  const byWeekday = useDbQuery((db) => getPagesByWeekday(db, year));
  const maxWeekday = Math.max(1, ...byWeekday);
  const bestDay = byWeekday.indexOf(Math.max(...byWeekday));

  return (
    <Screen title="Estatísticas" subtitle={`Seu ano de leitura em ${year}`}>
      <View style={styles.grid}>
        <StatTile value={summary.booksRead} label="livros lidos" />
        <StatTile value={numberFormat.format(summary.pagesRead)} label="páginas" />
        <StatTile value={numberFormat.format(Math.round(summary.minutesRead / 60))} label="horas" />
        <StatTile value={summary.daysRead} label="dias com leitura" />
      </View>

      {goal ? (
        <Card>
          <Text variant="heading">Meta do ano</Text>
          <ProgressBar value={summary.booksRead / goal.booksTarget} />
          <Text color="textSecondary">
            {summary.booksRead} de {goal.booksTarget} livros
          </Text>
        </Card>
      ) : null}

      <Card>
        <Text variant="heading">Páginas por dia da semana</Text>
        <View style={styles.chart}>
          {byWeekday.map((pages, i) => (
            <View key={WEEKDAYS[i]} style={styles.barColumn}>
              <View style={styles.barArea}>
                <View
                  style={[
                    styles.bar,
                    {
                      height: `${(pages / maxWeekday) * 100}%`,
                      backgroundColor: i === bestDay ? colors.accent : colors.primary,
                    },
                  ]}
                />
              </View>
              <Text variant="caption" color="textSecondary">
                {WEEKDAYS[i]}
              </Text>
            </View>
          ))}
        </View>
        {summary.pagesRead > 0 ? (
          <Text variant="caption" color="textSecondary">
            Você lê mais {bestDay === 0 || bestDay === 6 ? 'aos' : 'às'} {WEEKDAYS_PLURAL[bestDay]}.
          </Text>
        ) : null}
      </Card>

      <Text variant="caption" color="textSecondary">
        Mapa de calor, evolução mensal e sequências chegam nas Semanas 4 e 5.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.md },
  chart: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 160,
    marginTop: Spacing.sm,
  },
  barColumn: { flex: 1, alignItems: 'center', gap: Spacing.xs },
  barArea: { height: 130, width: '60%', justifyContent: 'flex-end' },
  bar: { width: '100%', borderTopLeftRadius: Radius.sm, borderTopRightRadius: Radius.sm },
});
