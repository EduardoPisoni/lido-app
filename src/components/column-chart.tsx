import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { staggered, useEntrance } from '@/components/reveal';
import { Text } from '@/components/ui';
import { Radius, Spacing, useColors } from '@/theme';

const PLOT_HEIGHT = 120;
/** Largura reservada ao número em cima da coluna (pode passar das vizinhas). */
const VALUE_WIDTH = 64;
/** Altura de uma linha de número; também quanto um número sobe para não encavalar. */
const VALUE_LINE = 18;
/** Até quantas linhas um número sobe (com três números, duas bastam). */
const MAX_RAISE = 2;

export type Column = {
  /** Rótulo curto, embaixo da barra */
  label: string;
  value: number;
  /** Valor curto, em cima da barra em destaque */
  shortValue: string;
  /** Frase completa, mostrada ao tocar e lida por leitores de tela */
  description: string;
};

/**
 * Gráfico de colunas. A maior fica sempre em amarelo (cor de destaque) e a
 * menor acima de zero em cinza (colunas zeradas, como meses que ainda não
 * chegaram, não contam); as duas sempre com o número em cima. Começa
 * selecionada a coluna `initialSelected` (ex.: o mês atual) ou, sem ela, a
 * maior. Tocar em outra coluna a seleciona: ela fica num verde mais claro e
 * também mostra o número. As colunas sobem, da esquerda para a direita, na
 * primeira vez que o gráfico aparece na tela.
 */
export function ColumnChart({
  columns,
  initialSelected,
}: {
  columns: Column[];
  initialSelected?: number;
}) {
  const colors = useColors();
  const [selected, setSelected] = useState<number | null>(null);
  const [width, setWidth] = useState(0);
  const { ref, onLayout, clock } = useEntrance();
  const max = Math.max(...columns.map((c) => c.value));
  // No empate, o número fica só na primeira das maiores.
  const maxIndex = max > 0 ? columns.findIndex((c) => c.value === max) : -1;
  const active = selected ?? initialSelected ?? Math.max(0, maxIndex);
  const nonZero = columns.map((c) => c.value).filter((v) => v > 0);
  const min = nonZero.length > 0 ? Math.min(...nonZero) : 0;
  // No empate, o número fica só na primeira das menores.
  const minIndex = min > 0 ? columns.findIndex((c) => c.value === min) : -1;
  const barHeight = (value: number) => (max > 0 ? (value / max) * PLOT_HEIGHT : 0);
  const raised = labelRaises(
    [maxIndex, minIndex, active].filter((i) => i >= 0),
    (i) => barHeight(columns[i].value),
    width / columns.length,
  );

  const barColor = (value: number, isActive: boolean) => {
    if (max > 0 && value === max) return colors.accent;
    if (min > 0 && value === min) return colors.chartLow;
    return isActive ? colors.primaryLight : colors.primary;
  };

  return (
    <View style={styles.container}>
      <View
        ref={ref}
        collapsable={false}
        style={styles.columns}
        onLayout={(e) => {
          setWidth(e.nativeEvent.layout.width);
          onLayout();
        }}>
        {columns.map((column, i) => (
          <Pressable
            key={i}
            accessibilityRole="button"
            accessibilityLabel={column.description}
            aria-selected={i === active}
            onPress={() => setSelected(i)}
            style={styles.column}>
            <View style={[styles.plot, { borderBottomColor: colors.border }]}>
              <Bar
                clock={clock}
                order={i / Math.max(1, columns.length - 1)}
                height={barHeight(column.value)}
                color={barColor(column.value, i === active)}
                label={raised.has(i) ? column.shortValue : null}
                raise={raised.get(i) ?? 0}
              />
            </View>
            <Text
              variant="caption"
              numberOfLines={1}
              color={i === active ? 'text' : 'textSecondary'}
              style={styles.label}>
              {column.label}
            </Text>
          </Pressable>
        ))}
      </View>
      <Text variant="caption" color="textSecondary" accessibilityLiveRegion="polite">
        {columns[active].description}
      </Text>
    </View>
  );
}

/** Uma coluna, que sobe da base, com o número surgindo junto. */
function Bar({
  clock,
  order,
  height,
  color,
  label,
  raise,
}: {
  clock: SharedValue<number>;
  order: number;
  height: number;
  color: string;
  label: string | null;
  raise: number;
}) {
  // A coluna inteira desliza para dentro de um recorte do tamanho dela: não refaz
  // o layout a cada quadro nem deforma os cantos.
  const barStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: (1 - staggered(clock.value, order)) * height }],
  }));
  const labelStyle = useAnimatedStyle(() => ({ opacity: staggered(clock.value, order) }));

  return (
    <>
      {label !== null ? (
        <Animated.View style={[{ marginBottom: raise * VALUE_LINE }, labelStyle]}>
          <Text variant="caption" numberOfLines={1} style={styles.value}>
            {label}
          </Text>
        </Animated.View>
      ) : null}
      <View style={[styles.barClip, { height }]}>
        <Animated.View style={[styles.bar, { height, backgroundColor: color }, barStyle]} />
      </View>
    </>
  );
}

/**
 * Em quantas linhas cada número sobe para não encostar nos outros. Vão em ordem
 * (maior, menor, selecionada): cada um fica na linha mais baixa que não esbarra
 * num número já colocado, perto na horizontal e na mesma altura.
 */
function labelRaises(
  indexes: number[],
  barTop: (index: number) => number,
  columnWidth: number,
): Map<number, number> {
  const placed = new Map<number, number>();
  const top = (i: number, raise: number) => barTop(i) + raise * VALUE_LINE;
  for (const i of indexes) {
    if (placed.has(i)) continue;
    let raise = 0;
    const collides = () =>
      [...placed].some(
        ([j, r]) =>
          Math.abs(i - j) * columnWidth < VALUE_WIDTH &&
          Math.abs(top(i, raise) - top(j, r)) < VALUE_LINE,
      );
    while (raise < MAX_RAISE && collides()) raise += 1;
    placed.set(i, raise);
  }
  return placed;
}

const styles = StyleSheet.create({
  container: { gap: Spacing.sm },
  columns: { flexDirection: 'row' },
  column: { flex: 1, gap: Spacing.xs },
  plot: {
    // Espaço para o número em cima da maior e, se preciso, mais duas linhas.
    height: PLOT_HEIGHT + 22 + MAX_RAISE * VALUE_LINE,
    alignItems: 'center',
    justifyContent: 'flex-end',
    borderBottomWidth: 1,
  },
  barClip: {
    width: '70%',
    maxWidth: 24,
    overflow: 'hidden',
  },
  bar: {
    borderTopLeftRadius: Radius.sm / 2,
    borderTopRightRadius: Radius.sm / 2,
  },
  // Mais largo que a coluna: o valor pode passar por cima das vizinhas.
  value: { width: VALUE_WIDTH, textAlign: 'center' },
  label: { textAlign: 'center' },
});
