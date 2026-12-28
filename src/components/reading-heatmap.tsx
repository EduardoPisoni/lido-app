import { useRef, useState, type ReactNode } from 'react';
import {
  Pressable,
  StyleSheet,
  View,
  type GestureResponderEvent,
  type ScrollViewInstance,
} from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { staggered, useEntrance } from '@/components/reveal';
import { Text } from '@/components/ui';
import { formatDateBr } from '@/db/dates';
import type { FinishedDay } from '@/db/stats';
import {
  HEAT_LIMITS,
  heatLevel,
  heatmapWeeks,
  type DailyReading,
  type Metric,
} from '@/db/stats-math';
import { formatMinutes, formatPages } from '@/lib/format';
import { Spacing, useColors } from '@/theme';

const CELL = 14;
const STEP = CELL + 3;
/** Quantas semanas cabem na tela, mais ou menos: só elas entram uma depois da outra. */
const VISIBLE_WEEKS = 18;
const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const WEEKDAY_LABELS = ['', 'Seg', '', 'Qua', '', 'Sex', ''];

type HeatmapProps = {
  year: number;
  /** Último dia do mapa: hoje, ou 31 de dezembro em anos passados */
  lastDay: string;
  daily: DailyReading[];
  metric: Metric;
  /** Livros terminados no ano: esses dias ficam com a cor de destaque */
  finished: FinishedDay[];
};

/**
 * Mapa de calor do ano: uma coluna por semana, uma célula por dia. As semanas
 * surgem em sequência na primeira vez que o mapa aparece na tela.
 */
export function ReadingHeatmap({ year, lastDay, daily, metric, finished }: HeatmapProps) {
  const colors = useColors();
  const scroll = useRef<ScrollViewInstance>(null);
  const [selected, setSelected] = useState<{ week: number; weekday: number } | null>(null);

  const { ref, onLayout, clock } = useEntrance();

  const weeks = heatmapWeeks(year, lastDay);
  const byDay = new Map(daily.map((d) => [d.day, d]));
  const selectedDay = selected ? weeks[selected.week][selected.weekday] : null;
  const yearInProgress = !lastDay.endsWith('-12-31');
  const finishedByDay = new Map<string, string[]>();
  for (const { day, title } of finished) {
    finishedByDay.set(day, [...(finishedByDay.get(day) ?? []), title]);
  }

  // As células são pequenas demais para um toque cada; o mapa inteiro recebe o toque.
  // A posição vem do início do toque (na web, o fim não a informa), mas o dia só é
  // escolhido no fim, para arrastar o mapa não selecionar nada.
  const touch = useRef({ x: 0, y: 0 });
  const rememberTouch = ({ nativeEvent }: GestureResponderEvent) => {
    touch.current = { x: nativeEvent.locationX, y: nativeEvent.locationY };
  };
  const selectTouched = () => {
    const week = Math.floor(touch.current.x / STEP);
    const weekday = Math.floor(touch.current.y / STEP);
    if (weeks[week]?.[weekday]) setSelected({ week, weekday });
  };

  return (
    <View style={styles.container}>
      <View ref={ref} collapsable={false} onLayout={onLayout} style={styles.body}>
        <View style={styles.weekdays}>
          {WEEKDAY_LABELS.map((label, i) => (
            <View key={i} style={styles.weekday}>
              <Text variant="caption" color="textSecondary" style={styles.small}>
                {label}
              </Text>
            </View>
          ))}
        </View>
        <ScrollView
          ref={scroll}
          horizontal
          showsHorizontalScrollIndicator={false}
          // No ano atual, o que interessa primeiro são as últimas semanas.
          onContentSizeChange={() => {
            if (yearInProgress) scroll.current?.scrollToEnd({ animated: false });
          }}>
          <View style={styles.scrollContent}>
            <MonthLabels weeks={weeks} />
            <Pressable
              accessibilityRole="image"
              accessibilityLabel={`Mapa de calor de ${year}: ${daily.length} ${
                daily.length === 1 ? 'dia' : 'dias'
              } com leitura, ${finished.length} ${
                finished.length === 1 ? 'livro terminado' : 'livros terminados'
              }`}
              testID="heatmap"
              onPressIn={rememberTouch}
              onPress={selectTouched}>
              <HeatmapCells
                weeks={weeks}
                byDay={byDay}
                metric={metric}
                finishedDays={finishedByDay}
                clock={clock}
                // As primeiras semanas à vista: no ano atual, o mapa abre no fim.
                firstVisible={yearInProgress ? Math.max(0, weeks.length - VISIBLE_WEEKS) : 0}
              />
              {selected ? (
                <View
                  pointerEvents="none"
                  style={[
                    styles.selection,
                    {
                      left: selected.week * STEP - 2,
                      top: selected.weekday * STEP - 2,
                      borderColor: colors.text,
                    },
                  ]}
                />
              ) : null}
            </Pressable>
          </View>
        </ScrollView>
      </View>
      <HeatmapLegend metric={metric} />
      {finished.length > 0 ? (
        <View style={styles.legendItem}>
          <View style={[styles.swatch, { backgroundColor: colors.accent }]} />
          <Text variant="caption" color="textSecondary" style={styles.small}>
            livro terminado
          </Text>
        </View>
      ) : null}
      <Text variant="caption" color="textSecondary" accessibilityLiveRegion="polite">
        {selectedDay
          ? describeDay(selectedDay, byDay.get(selectedDay), finishedByDay.get(selectedDay))
          : 'Toque em um dia para ver quanto você leu.'}
      </Text>
    </View>
  );
}

function MonthLabels({ weeks }: { weeks: (string | null)[][] }) {
  return (
    <View style={styles.months}>
      {weeks.map((week, i) => {
        const firstOfMonth = week.find((day) => day?.endsWith('-01'));
        if (!firstOfMonth) return null;
        return (
          <Text
            key={i}
            variant="caption"
            color="textSecondary"
            style={[styles.small, styles.month, { left: i * STEP }]}>
            {MONTHS[Number(firstOfMonth.slice(5, 7)) - 1]}
          </Text>
        );
      })}
    </View>
  );
}

function HeatmapCells({
  weeks,
  byDay,
  metric,
  finishedDays,
  clock,
  firstVisible,
}: {
  weeks: (string | null)[][];
  byDay: Map<string, DailyReading>;
  metric: Metric;
  /** Dias em que um livro foi terminado, pintados com a cor de destaque */
  finishedDays: Map<string, string[]>;
  clock: SharedValue<number>;
  firstVisible: number;
}) {
  const colors = useColors();
  return (
    <View pointerEvents="none" style={styles.weeks}>
      {weeks.map((week, i) => (
        <Week
          key={i}
          clock={clock}
          order={Math.max(0, Math.min(1, (i - firstVisible) / (VISIBLE_WEEKS - 1)))}>
          {week.map((day, j) => (
            <View
              key={j}
              style={[
                styles.cell,
                day
                  ? {
                      backgroundColor:
                        finishedDays.has(day)
                          ? colors.accent
                          : colors.heatmap[heatLevel(byDay.get(day), metric)],
                    }
                  : null,
              ]}
            />
          ))}
        </Week>
      ))}
    </View>
  );
}

function Week({
  clock,
  order,
  children,
}: {
  clock: SharedValue<number>;
  order: number;
  children: ReactNode;
}) {
  const style = useAnimatedStyle(() => ({ opacity: staggered(clock.value, order) }));
  return <Animated.View style={[styles.week, style]}>{children}</Animated.View>;
}

function HeatmapLegend({ metric }: { metric: Metric }) {
  const colors = useColors();
  const [a, b, c] = HEAT_LIMITS[metric];
  const labels = ['0', `até ${a}`, `${a + 1}–${b}`, `${b + 1}–${c}`, `${c + 1}+`];
  return (
    <View style={styles.legend}>
      {labels.map((label, level) => (
        <View key={label} style={styles.legendItem}>
          <View style={[styles.swatch, { backgroundColor: colors.heatmap[level] }]} />
          <Text variant="caption" color="textSecondary" style={styles.small}>
            {label}
          </Text>
        </View>
      ))}
      <Text variant="caption" color="textSecondary" style={styles.small}>
        {metric === 'pages' ? 'páginas' : 'minutos'}
      </Text>
    </View>
  );
}

function describeDay(
  day: string,
  reading: DailyReading | undefined,
  finishedTitles: string[] = [],
): string {
  const amounts = reading
    ? [
        reading.pages > 0 ? formatPages(reading.pages) : null,
        reading.minutes > 0 ? formatMinutes(reading.minutes) : null,
      ].filter(Boolean).join(' · ') || 'leitura registrada'
    : 'sem leitura';
  const finishedText =
    finishedTitles.length > 0 ? ` · terminou ${finishedTitles.map((t) => `"${t}"`).join(' e ')}` : '';
  return `${formatDateBr(day)}: ${amounts}${finishedText}`;
}

const styles = StyleSheet.create({
  container: { gap: Spacing.sm },
  body: { flexDirection: 'row', gap: Spacing.xs },
  weekdays: { paddingTop: 20 },
  weekday: { height: STEP, justifyContent: 'center' },
  small: { fontSize: 11, lineHeight: 14 },
  // A folga à direita deixa caber o nome de um mês que começou na última semana.
  scrollContent: { paddingRight: Spacing.md, paddingBottom: 2, paddingLeft: 2 },
  months: { height: 20 },
  month: { position: 'absolute', width: 2 * STEP },
  weeks: { flexDirection: 'row' },
  week: { width: STEP },
  cell: { width: CELL, height: CELL, marginBottom: STEP - CELL, borderRadius: 3 },
  swatch: { width: CELL, height: CELL, borderRadius: 3 },
  selection: {
    position: 'absolute',
    width: CELL + 4,
    height: CELL + 4,
    borderWidth: 2,
    borderRadius: 5,
  },
  legend: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: Spacing.sm },
  legendItem: { flexDirection: 'row', gap: Spacing.xs },
});
