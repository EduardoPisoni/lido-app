/**
 * Componentes visuais básicos, já com as cores e fontes do Lido.
 */
import type { ReactNode } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text as RNText,
  View,
  type PressableProps,
  type StyleProp,
  type TextProps as RNTextProps,
  type ViewProps,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  Radius,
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

type ScreenProps = {
  title: string;
  subtitle?: string;
  children?: ReactNode;
};

/** Tela com rolagem, margens e título no padrão do app. */
export function Screen({ title, subtitle, children }: ScreenProps) {
  const colors = useColors();
  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView contentContainerStyle={styles.screenContent}>
        <View style={styles.screenHeader}>
          <Text variant="title">{title}</Text>
          {subtitle ? <Text color="textSecondary">{subtitle}</Text> : null}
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
  screenHeader: {
    gap: Spacing.xs,
    marginBottom: Spacing.sm,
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
