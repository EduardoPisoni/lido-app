import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { STATUS_OPTIONS } from '@/db/labels';
import { READING_STATUSES, type ReadingStatus } from '@/db/schema';
import { Radius, Spacing, useColors } from '@/theme';

import type { SelectOption } from './select';
import { Text, type IconName } from './ui';

/** Ícone de cada status de leitura. A cor vem de `colors.status`. */
export const STATUS_ICONS: Record<ReadingStatus, IconName> = {
  reading: 'book',
  want_to_read: 'bookmark',
  read: 'checkmark-circle',
  abandoned: 'archive',
};

export function statusLabel(status: ReadingStatus): string {
  return STATUS_OPTIONS.find((s) => s.value === status)?.label ?? status;
}

/** Opções de status para um `Select`, com ícone e cor de cada um. */
export function useStatusOptions(): SelectOption<ReadingStatus>[] {
  const colors = useColors();
  return READING_STATUSES.map((status) => ({
    value: status,
    label: statusLabel(status),
    icon: STATUS_ICONS[status],
    iconColor: colors.status[status],
  }));
}

/**
 * Selo do status: `pill` tem ícone e nome; `corner` é um triângulo com o ícone
 * no canto superior direito da capa, na grade. Quem usa `corner` deve pô-lo
 * dentro de uma View com `overflow: 'hidden'` e o mesmo arredondamento da capa.
 */
export function StatusBadge({
  status,
  variant = 'pill',
  style,
}: {
  status: ReadingStatus;
  variant?: 'pill' | 'corner';
  style?: StyleProp<ViewStyle>;
}) {
  const colors = useColors();

  if (variant === 'corner') {
    return (
      <View pointerEvents="none" style={[styles.corner, style]}>
        {/* Triângulo feito com bordas: só a de cima tem cor, a da esquerda é transparente. */}
        <View style={[styles.triangle, { borderTopColor: colors.statusFill[status] }]} />
        <Ionicons
          name={STATUS_ICONS[status]}
          size={13}
          color={colors.statusOnFill[status]}
          style={styles.cornerIcon}
        />
      </View>
    );
  }

  // O ícone leva a cor; o nome fica na cor do texto, legível em qualquer status.
  return (
    <View style={[styles.pill, { backgroundColor: `${colors.statusFill[status]}26` }, style]}>
      <Ionicons name={STATUS_ICONS[status]} size={14} color={colors.status[status]} />
      <Text variant="caption">{statusLabel(status)}</Text>
    </View>
  );
}

/** Lado do triângulo do canto da capa. */
const CORNER = 36;

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: Spacing.xs,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
  },
  corner: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: CORNER,
    height: CORNER,
  },
  triangle: {
    width: 0,
    height: 0,
    borderTopWidth: CORNER,
    borderLeftWidth: CORNER,
    borderLeftColor: 'transparent',
  },
  cornerIcon: { position: 'absolute', top: 4, right: 4 },
});
