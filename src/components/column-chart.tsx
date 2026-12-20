import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import { Radius, Spacing, useColors } from '@/theme';

const PLOT_HEIGHT = 120;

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
 * Gráfico de colunas. A maior começa em destaque, com o valor em cima; tocar em
 * outra coluna passa o destaque para ela.
 */
export function ColumnChart({ columns }: { columns: Column[] }) {
  const colors = useColors();
  const [selected, setSelected] = useState<number | null>(null);
  const max = Math.max(...columns.map((c) => c.value));
  const active = selected ?? columns.findIndex((c) => c.value === max);

  return (
    <View style={styles.container}>
      <View style={styles.columns}>
        {columns.map((column, i) => (
          <Pressable
            key={i}
            accessibilityRole="button"
            accessibilityLabel={column.description}
            aria-selected={i === active}
            onPress={() => setSelected(i)}
            style={styles.column}>
            <View style={[styles.plot, { borderBottomColor: colors.border }]}>
              {i === active ? (
                <Text variant="caption" numberOfLines={1} style={styles.value}>
                  {column.shortValue}
                </Text>
              ) : null}
              <View
                style={[
                  styles.bar,
                  {
                    height: max > 0 ? (column.value / max) * PLOT_HEIGHT : 0,
                    backgroundColor: i === active ? colors.accent : colors.primary,
                  },
                ]}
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

const styles = StyleSheet.create({
  container: { gap: Spacing.sm },
  columns: { flexDirection: 'row' },
  column: { flex: 1, gap: Spacing.xs },
  plot: {
    height: PLOT_HEIGHT + 22,
    alignItems: 'center',
    justifyContent: 'flex-end',
    borderBottomWidth: 1,
  },
  bar: {
    width: '70%',
    maxWidth: 24,
    borderTopLeftRadius: Radius.sm / 2,
    borderTopRightRadius: Radius.sm / 2,
  },
  // Mais largo que a coluna: o valor pode passar por cima das vizinhas.
  value: { width: 64, textAlign: 'center' },
  label: { textAlign: 'center' },
});
