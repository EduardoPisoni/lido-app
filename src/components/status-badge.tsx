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
 * Selo do status: `pill` tem ícone e nome; `dot` é só o ícone num círculo,
 * para ficar sobre a capa na grade.
 */
export function StatusBadge({
  status,
  variant = 'pill',
  style,
}: {
  status: ReadingStatus;
  variant?: 'pill' | 'dot';
  style?: StyleProp<ViewStyle>;
}) {
  const colors = useColors();
  const color = colors.status[status];

  if (variant === 'dot') {
    return (
      <View
        style={[styles.dot, { backgroundColor: colors.surface, borderColor: colors.border }, style]}>
        <Ionicons name={STATUS_ICONS[status]} size={14} color={color} />
      </View>
    );
  }

  return (
    <View style={[styles.pill, { backgroundColor: `${color}1F` }, style]}>
      <Ionicons name={STATUS_ICONS[status]} size={14} color={color} />
      <Text variant="caption" style={{ color }}>
        {statusLabel(status)}
      </Text>
    </View>
  );
}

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
  dot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
