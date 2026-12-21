import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import type { Confirmation } from '@/lib/reading-actions';
import { Radius, Spacing, useColors } from '@/theme';

import { ActionSheet } from './action-sheet';
import { Text, type IconName } from './ui';

export type SelectOption<T extends string> = {
  value: T;
  label: string;
  icon?: IconName;
  iconColor?: string;
  /** Quantidade mostrada ao lado do nome (ex.: livros em cada status) */
  count?: number;
  /** Abre um novo grupo no painel, com um espaço antes da opção */
  separated?: boolean;
};

/**
 * Campo de escolha única: mostra só a opção escolhida e abre um painel com as
 * outras. `confirm` pode pedir confirmação antes de trocar (no próprio painel).
 */
export function Select<T extends string>({
  label,
  title = label,
  options,
  value,
  onChange,
  confirm,
  style,
}: {
  /** Nome do campo, lido pelo leitor de tela */
  label: string;
  /** Título do painel */
  title?: string;
  options: readonly SelectOption<T>[];
  value: T;
  onChange: (value: T) => void;
  confirm?: (next: T) => Confirmation | null;
  style?: StyleProp<ViewStyle>;
}) {
  const colors = useColors();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState<{ next: T; confirmation: Confirmation } | null>(null);
  const current = options.find((o) => o.value === value) ?? options[0];

  const close = () => {
    setOpen(false);
    setPending(null);
  };

  const apply = (next: T) => {
    onChange(next);
    close();
  };

  const choose = (next: T) => {
    if (next === value) {
      close();
      return;
    }
    const confirmation = confirm?.(next) ?? null;
    if (confirmation) setPending({ next, confirmation });
    else apply(next);
  };

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${current.label}${
          current.count !== undefined ? ` (${current.count})` : ''
        }`}
        accessibilityHint="Toque para escolher outra opção"
        onPress={() => setOpen(true)}
        style={({ pressed }) => [
          styles.trigger,
          { backgroundColor: colors.surface, borderColor: colors.border },
          pressed && { opacity: 0.8 },
          style,
        ]}>
        {current.icon ? (
          <Ionicons
            name={current.icon}
            size={18}
            color={current.iconColor ?? colors.textSecondary}
          />
        ) : null}
        <Text variant="bodyStrong" numberOfLines={1} style={styles.label}>
          {current.label}
        </Text>
        {current.count !== undefined ? (
          <Text variant="caption" color="textSecondary">
            {current.count}
          </Text>
        ) : null}
        <Ionicons name="chevron-down" size={18} color={colors.textSecondary} />
      </Pressable>

      <ActionSheet
        visible={open}
        title={pending ? pending.confirmation.title : title}
        message={pending?.confirmation.message}
        actions={
          pending
            ? [{ label: 'Mudar', onPress: () => apply(pending.next) }]
            : options.map((option) => ({
                label:
                  option.count !== undefined ? `${option.label} (${option.count})` : option.label,
                icon: option.icon,
                iconColor: option.iconColor,
                selected: option.value === value,
                separated: option.separated,
                onPress: () => choose(option.value),
              }))
        }
        onClose={close}
      />
    </>
  );
}

const styles = StyleSheet.create({
  trigger: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    borderWidth: 1,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.md,
  },
  label: { flex: 1 },
});
