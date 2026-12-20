/**
 * Componentes visuais básicos, já com as cores e fontes do Lido.
 */
import type { ReactNode } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text as RNText,
  TextInput,
  View,
  type PressableProps,
  type StyleProp,
  type TextInputProps,
  type TextProps as RNTextProps,
  type ViewProps,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  Radius,
  Fonts,
  Spacing,
  Typography,
  useColors,
  type ColorName,
  type TypographyVariant,
} from '@/theme';

type TextProps = RNTextProps & {
  variant?: TypographyVariant;
  color?: ColorName;
};

export function Text({ variant = 'body', color = 'text', style, ...rest }: TextProps) {
  const colors = useColors();
  return <RNText style={[Typography[variant], { color: colors[color] }, style]} {...rest} />;
}

/** Título e subtítulo no topo de uma tela. */
export function ScreenHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <View style={styles.screenHeader}>
      <Text variant="title">{title}</Text>
      {subtitle ? <Text color="textSecondary">{subtitle}</Text> : null}
    </View>
  );
}

type ScreenProps = {
  title: string;
  subtitle?: string;
  /** Botão ou ação ao lado do título */
  action?: ReactNode;
  children?: ReactNode;
};

/** Tela com rolagem, margens e título no padrão do app. */
export function Screen({ title, subtitle, action, children }: ScreenProps) {
  const colors = useColors();
  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView contentContainerStyle={styles.screenContent}>
        <View style={styles.screenHeaderRow}>
          <View style={styles.screenHeader}>
            <Text variant="title">{title}</Text>
            {subtitle ? <Text color="textSecondary">{subtitle}</Text> : null}
          </View>
          {action}
        </View>
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

export function Card({ style, ...rest }: ViewProps) {
  const colors = useColors();
  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.surface, borderColor: colors.border },
        style,
      ]}
      {...rest}
    />
  );
}

type ButtonProps = Omit<PressableProps, 'style'> & {
  label: string;
  variant?: 'primary' | 'secondary';
  style?: StyleProp<ViewStyle>;
};

export function Button({ label, variant = 'primary', style, ...rest }: ButtonProps) {
  const colors = useColors();
  const primary = variant === 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.button,
        primary
          ? { backgroundColor: colors.primary }
          : { borderColor: colors.border, borderWidth: 1, backgroundColor: colors.surface },
        pressed && { opacity: 0.8 },
        style,
      ]}
      {...rest}>
      <RNText
        style={[
          Typography.bodyStrong,
          { color: primary ? colors.onPrimary : colors.text, textAlign: 'center' },
        ]}>
        {label}
      </RNText>
    </Pressable>
  );
}

/** Campo de texto com rótulo opcional. */
export function TextField({
  label,
  style,
  ...rest
}: TextInputProps & { label?: string }) {
  const colors = useColors();
  return (
    <View style={styles.field}>
      {label ? (
        <Text variant="caption" color="textSecondary">
          {label}
        </Text>
      ) : null}
      <TextInput
        placeholderTextColor={colors.textSecondary}
        selectionColor={colors.primary}
        style={[
          styles.input,
          { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text },
          style,
        ]}
        {...rest}
      />
    </View>
  );
}

/** Opção selecionável em forma de pílula (filtros, status, formato). */
export function Chip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        selected
          ? { backgroundColor: colors.primary, borderColor: colors.primary }
          : { backgroundColor: colors.surface, borderColor: colors.border },
        pressed && { opacity: 0.8 },
      ]}>
      <RNText
        style={[
          Typography.caption,
          { fontFamily: Fonts.semibold, color: selected ? colors.onPrimary : colors.text },
        ]}>
        {label}
      </RNText>
    </Pressable>
  );
}

/** Número grande com legenda, usado nos resumos de estatística. */
export function StatTile({ value, label }: { value: string | number; label: string }) {
  return (
    <Card style={styles.statTile}>
      <Text variant="number">{value}</Text>
      <Text variant="caption" color="textSecondary">
        {label}
      </Text>
    </Card>
  );
}

/** Barra de progresso simples (0 a 1). */
export function ProgressBar({ value }: { value: number }) {
  const colors = useColors();
  const pct = Math.max(0, Math.min(1, value)) * 100;
  return (
    <View style={[styles.progressTrack, { backgroundColor: colors.border }]}>
      <View style={[styles.progressFill, { width: `${pct}%`, backgroundColor: colors.primary }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  screenContent: {
    padding: Spacing.md,
    paddingBottom: 120,
    gap: Spacing.md,
  },
  screenHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  screenHeader: {
    flex: 1,
    gap: Spacing.xs,
  },
  card: {
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  button: {
    borderRadius: Radius.pill,
    paddingVertical: 14,
    paddingHorizontal: Spacing.lg,
  },
  field: {
    gap: Spacing.xs,
  },
  input: {
    ...Typography.body,
    borderRadius: Radius.sm,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  chip: {
    borderRadius: Radius.pill,
    borderWidth: 1,
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  statTile: {
    flexGrow: 1,
    flexBasis: '45%',
    gap: Spacing.xs,
  },
  progressTrack: {
    height: 8,
    borderRadius: Radius.pill,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: Radius.pill,
  },
});
