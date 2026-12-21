import Ionicons from '@expo/vector-icons/Ionicons';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Radius, Spacing, useColors } from '@/theme';

import { Button, Text, type IconName } from './ui';

export type SheetAction = {
  label: string;
  icon?: IconName;
  iconColor?: string;
  /** Marca a opção atual (ex.: a ordenação escolhida) */
  selected?: boolean;
  /** Abre um novo grupo, com um espaço antes da opção */
  separated?: boolean;
  /** Apaga dados: ícone e texto em vermelho */
  destructive?: boolean;
  onPress: () => void;
};

/**
 * Painel de opções que sobe de baixo da tela. As ações não fecham o painel
 * sozinhas: quem usa decide se fecha ou troca o conteúdo (por exemplo, para
 * pedir confirmação dentro do próprio painel, sem abrir um alerta por cima).
 */
export function ActionSheet({
  visible,
  title,
  message,
  actions,
  onClose,
  cancelLabel = 'Cancelar',
}: {
  visible: boolean;
  title?: string;
  message?: string;
  actions: SheetAction[];
  onClose: () => void;
  cancelLabel?: string;
}) {
  const colors = useColors();
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Fechar"
          onPress={onClose}
          style={[StyleSheet.absoluteFill, styles.backdrop]}
        />
        <View
          accessibilityViewIsModal
          style={[
            styles.sheet,
            {
              backgroundColor: colors.surface,
              paddingBottom: insets.bottom + Spacing.md,
            },
          ]}>
          {title || message ? (
            <View style={styles.header}>
              {title ? (
                <Text variant="heading" accessibilityRole="header">
                  {title}
                </Text>
              ) : null}
              {message ? <Text color="textSecondary">{message}</Text> : null}
            </View>
          ) : null}
          {actions.map((action) => (
            <Pressable
              key={action.label}
              accessibilityRole="button"
              aria-selected={action.selected}
              onPress={action.onPress}
              style={({ pressed }) => [
                styles.action,
                { borderTopColor: colors.border },
                action.separated && styles.separated,
                pressed && { backgroundColor: colors.background },
              ]}>
              {action.icon ? (
                <Ionicons
                  name={action.icon}
                  size={22}
                  color={
                    action.destructive ? colors.danger : (action.iconColor ?? colors.textSecondary)
                  }
                />
              ) : null}
              <Text
                variant="bodyStrong"
                style={[styles.actionLabel, action.destructive && { color: colors.danger }]}>
                {action.label}
              </Text>
              {action.selected ? (
                <Ionicons name="checkmark" size={22} color={colors.primary} />
              ) : null}
            </Pressable>
          ))}
          <Button label={cancelLabel} variant="secondary" onPress={onClose} style={styles.cancel} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { backgroundColor: 'rgba(0, 0, 0, 0.4)' },
  sheet: {
    borderTopLeftRadius: Radius.lg,
    borderTopRightRadius: Radius.lg,
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.lg,
  },
  header: { gap: Spacing.xs, paddingBottom: Spacing.md },
  action: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: Spacing.xs,
  },
  separated: { marginTop: Spacing.md },
  actionLabel: { flex: 1 },
  cancel: { marginTop: Spacing.md },
});
