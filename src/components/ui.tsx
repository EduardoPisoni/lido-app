/**
 * Componentes visuais básicos, já com as cores e fontes do Lido.
 */
import Ionicons from '@expo/vector-icons/Ionicons';
import { useState, type ComponentProps, type ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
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
import Animated, {
  Easing,
  FadeIn,
  FadeOut,
  LinearTransition,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { RevealScrollView, useRevealed } from '@/components/reveal';
import {
  Radius,
  Spacing,
  Typography,
  useColors,
  type ColorName,
  type TypographyVariant,
} from '@/theme';

export type IconName = ComponentProps<typeof Ionicons>['name'];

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
  children?: ReactNode;
  /**
   * Desvia da barra de status. Só para telas sem cabeçalho (as abas já têm o
   * cabeçalho fixo, que faz isso).
   */
  safeAreaTop?: boolean;
};

/** Tela com rolagem, margens e título no padrão do app. */
export function Screen({ title, subtitle, children, safeAreaTop = false }: ScreenProps) {
  const colors = useColors();
  return (
    <SafeAreaView
      edges={safeAreaTop ? ['top'] : []}
      style={{ flex: 1, backgroundColor: colors.background }}>
      {/* No iOS a própria ScrollView desvia do teclado. */}
      <KeyboardAvoidingView
        behavior="padding"
        enabled={Platform.OS === 'android'}
        style={{ flex: 1 }}>
        <RevealScrollView
          automaticallyAdjustKeyboardInsets
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.screenContent}>
          <ScreenHeader title={title} subtitle={subtitle} />
          {children}
        </RevealScrollView>
      </KeyboardAvoidingView>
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

/**
 * Cartão que abre e fecha ao tocar no topo. Fechado, mostra só o título e o
 * `summary` (o estado atual, por exemplo); aberto, mostra também o conteúdo.
 */
export function Accordion({
  title,
  summary,
  children,
  defaultOpen = false,
}: {
  title: string;
  summary?: string;
  children: ReactNode;
  defaultOpen?: boolean;
}) {
  const colors = useColors();
  const [open, setOpen] = useState(defaultOpen);
  return (
    // `layout` anima a altura deste cartão e a posição dos vizinhos que também
    // forem Accordion. Com "reduzir movimento" ligado no celular, não anima.
    <Animated.View
      layout={LinearTransition.duration(ACCORDION_MS)}
      style={[
        styles.card,
        styles.accordion,
        { backgroundColor: colors.surface, borderColor: colors.border },
      ]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={summary ? `${title}. ${summary}` : title}
        accessibilityHint={open ? 'Toque para fechar' : 'Toque para abrir'}
        aria-expanded={open}
        onPress={() => setOpen((value) => !value)}
        style={({ pressed }) => [styles.accordionHeader, pressed && { opacity: 0.7 }]}>
        <View style={styles.accordionTitle}>
          <Text variant="heading">{title}</Text>
          {summary ? <Text color="textSecondary">{summary}</Text> : null}
        </View>
        <Ionicons
          name={open ? 'chevron-up' : 'chevron-down'}
          size={20}
          color={colors.textSecondary}
        />
      </Pressable>
      {open ? (
        <Animated.View
          entering={FadeIn.duration(ACCORDION_MS)}
          exiting={FadeOut.duration(ACCORDION_MS / 2)}
          style={styles.accordionBody}>
          {children}
        </Animated.View>
      ) : null}
    </Animated.View>
  );
}

const ACCORDION_MS = 200;

type ButtonProps = Omit<PressableProps, 'style'> & {
  label: string;
  /**
   * `danger` (preenchido) e `dangerOutline` (só contorno): vermelhos, só para
   * excluir. O contorno serve para exclusões menores na mesma tela que uma
   * principal. Sempre peça confirmação antes de apagar.
   */
  variant?: 'primary' | 'secondary' | 'danger' | 'dangerOutline';
  /** Ícone antes do texto, na mesma cor dele (ex.: `trash-outline` nos de excluir) */
  icon?: IconName;
  style?: StyleProp<ViewStyle>;
};

export function Button({ label, variant = 'primary', icon, style, ...rest }: ButtonProps) {
  const colors = useColors();
  const look = {
    primary: { box: { backgroundColor: colors.primary }, text: colors.onPrimary },
    secondary: {
      box: { borderColor: colors.border, borderWidth: 1, backgroundColor: colors.surface },
      text: colors.text,
    },
    danger: { box: { backgroundColor: colors.danger }, text: colors.onDanger },
    dangerOutline: {
      box: { borderColor: colors.danger, borderWidth: 1, backgroundColor: colors.surface },
      text: colors.danger,
    },
  }[variant];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.button, look.box, pressed && { opacity: 0.8 }, style]}
      {...rest}>
      {icon ? <Ionicons name={icon} size={20} color={look.text} /> : null}
      <RNText style={[Typography.bodyStrong, { color: look.text, textAlign: 'center' }]}>
        {label}
      </RNText>
    </Pressable>
  );
}

type ChipOption<T extends string> = { value: T; label: string };

/**
 * Opções lado a lado em que só uma fica marcada (filtros e escolhas de
 * formulário). Com `value` nulo, nenhuma fica marcada.
 */
export function ChipGroup<T extends string>({
  options,
  value,
  onChange,
}: {
  options: readonly ChipOption<T>[];
  value: T | null;
  onChange: (value: T) => void;
}) {
  const colors = useColors();
  return (
    <View accessibilityRole="radiogroup" style={styles.chips}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            aria-checked={selected}
            onPress={() => onChange(option.value)}
            style={[
              styles.chip,
              {
                backgroundColor: selected ? colors.primary : colors.surface,
                borderColor: selected ? colors.primary : colors.border,
              },
            ]}>
            <Text variant="caption" color={selected ? 'onPrimary' : 'text'}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/**
 * Botão só com ícone, do tamanho mínimo de toque (44 pt). Com `small`, é desenhado
 * menor, para dentro de cartões, mas a área de toque continua a mesma.
 */
export function IconButton({
  icon,
  label,
  onPress,
  selected = false,
  small = false,
}: {
  icon: IconName;
  /** Lido pelo leitor de tela */
  label: string;
  onPress: () => void;
  selected?: boolean;
  small?: boolean;
}) {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      aria-selected={selected}
      onPress={onPress}
      hitSlop={small ? 6 : undefined}
      style={({ pressed }) => [
        styles.iconButton,
        small && styles.iconButtonSmall,
        {
          backgroundColor: selected ? colors.primary : colors.surface,
          borderColor: selected ? colors.primary : colors.border,
        },
        pressed && { opacity: 0.8 },
      ]}>
      <Ionicons
        name={icon}
        size={small ? 16 : 20}
        color={selected ? colors.onPrimary : colors.text}
      />
    </Pressable>
  );
}

type TextFieldProps = Omit<TextInputProps, 'style'> & {
  label: string;
  /** Ícone pequeno antes do rótulo, que diz do que é o campo (data, livros...) */
  icon?: IconName;
  hint?: string;
  error?: string;
};

/** Campo de texto com rótulo, dica e mensagem de erro. */
export function TextField({ label, icon, hint, error, ...rest }: TextFieldProps) {
  const colors = useColors();
  const message = error ?? hint;
  return (
    <View style={styles.field}>
      <View style={styles.fieldLabel}>
        {icon ? <Ionicons name={icon} size={16} color={colors.textSecondary} /> : null}
        <Text variant="caption" color="textSecondary" style={styles.fieldLabelText}>
          {label}
        </Text>
      </View>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.textSecondary}
        style={[
          styles.input,
          {
            color: colors.text,
            backgroundColor: colors.surface,
            borderColor: error ? colors.accent : colors.border,
          },
          rest.multiline && styles.multiline,
        ]}
        {...rest}
      />
      {message ? (
        <Text
          variant="caption"
          color={error ? 'accentText' : 'textSecondary'}
          accessibilityLiveRegion={error ? 'polite' : 'none'}>
          {message}
        </Text>
      ) : null}
    </View>
  );
}

/** Número grande com o ícone ao lado, para dentro de um cartão. */
export function StatValue({ value, icon }: { value: string | number; icon?: IconName }) {
  const colors = useColors();
  return (
    <View style={styles.statValue}>
      {icon ? <Ionicons name={icon} size={24} color={colors.primary} /> : null}
      {/* Números compridos ("12h 35min") encolhem para caber ao lado do ícone. */}
      <Text
        variant="number"
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.5}
        style={styles.statNumber}>
        {value}
      </Text>
    </View>
  );
}

/**
 * Número grande com legenda, usado nos resumos de estatística. `icon` vai ao
 * lado do número e diz do que ele é (páginas, horas...). `detail` vai numa
 * linha abaixo da legenda; `trend` pinta essa linha de verde (alta) ou vermelho (queda).
 * `description` explica como o número é calculado. `wide` ocupa a linha inteira.
 */
export function StatTile({
  value,
  label,
  icon,
  detail,
  trend,
  description,
  wide = false,
}: {
  value: string | number;
  label: string;
  icon?: IconName;
  detail?: string;
  trend?: 'up' | 'down';
  description?: string;
  wide?: boolean;
}) {
  const colors = useColors();
  return (
    <Card style={[styles.statTile, wide && styles.statTileWide]}>
      <StatValue value={value} icon={icon} />
      <Text variant="caption" color="textSecondary">
        {label}
      </Text>
      {detail ? (
        <Text
          variant="caption"
          color="textSecondary"
          style={trend && { color: trend === 'up' ? colors.trendUp : colors.trendDown }}>
          {detail}
        </Text>
      ) : null}
      {description ? <Description>{description}</Description> : null}
    </Card>
  );
}

/** Frase que explica o que um cartão mostra. Em itálico, para não se confundir com os dados. */
export function Description({ children }: { children: ReactNode }) {
  return (
    <Text variant="caption" color="textSecondary" style={styles.description}>
      {children}
    </Text>
  );
}

/** Linha fina que separa partes da tela. */
export function Divider() {
  const colors = useColors();
  return <View style={[styles.divider, { backgroundColor: colors.border }]} />;
}

/**
 * Barra de progresso simples (0 a 1). Com `goal`, é a barra de uma meta: ao
 * chegar a 100% fica amarela (cor de destaque, a das conquistas) e enche do
 * zero na primeira vez que aparece na tela.
 */
export function ProgressBar({ value, goal = false }: { value: number; goal?: boolean }) {
  const colors = useColors();
  const pct = Math.max(0, Math.min(1, value)) * 100;
  return (
    <View style={[styles.progressTrack, { backgroundColor: colors.border }]}>
      {goal ? (
        <GoalFill pct={pct} color={value >= 1 ? colors.accent : colors.primary} />
      ) : (
        <View
          style={[styles.progressFill, { width: `${pct}%`, backgroundColor: colors.primary }]}
        />
      )}
    </View>
  );
}

const FILL_MS = 900;

/**
 * Preenchimento que enche na primeira vez que a barra aparece na tela e, depois,
 * vai do valor antigo ao novo. Com "reduzir movimento" ligado no celular, não anima.
 */
function GoalFill({ pct, color }: { pct: number; color: string }) {
  const { ref, revealed, focused, onLayout } = useRevealed();
  const filled = useSharedValue(0);

  useAnimatedReaction(
    // Com outra tela por cima, espera: a mudança de valor é vista na volta.
    () => (revealed.value && focused ? pct : null),
    (target) => {
      if (target === null) return;
      filled.value = withTiming(target, { duration: FILL_MS, easing: Easing.out(Easing.cubic) });
    },
    [pct, focused],
  );

  // Desliza a barra cheia para dentro do trilho em vez de mudar a largura, que
  // refaria o layout a cada quadro.
  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: `${filled.value - 100}%` }],
  }));

  return (
    <View ref={ref} collapsable={false} onLayout={onLayout} style={styles.progressGoal}>
      <Animated.View style={[styles.progressFill, { backgroundColor: color }, style]} />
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
  accordionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    minHeight: 44,
  },
  accordionTitle: {
    flex: 1,
    gap: Spacing.xs,
  },
  accordion: {
    // O conteúdo some com fade enquanto o cartão encolhe; não deixa vazar.
    overflow: 'hidden',
  },
  accordionBody: {
    gap: Spacing.sm,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    borderRadius: Radius.pill,
    paddingVertical: 14,
    paddingHorizontal: Spacing.lg,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  chip: {
    minHeight: 44,
    justifyContent: 'center',
    borderRadius: Radius.pill,
    borderWidth: 1,
    paddingHorizontal: Spacing.md,
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: Radius.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconButtonSmall: {
    width: 32,
    height: 32,
  },
  field: {
    gap: Spacing.xs,
  },
  fieldLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  fieldLabelText: {
    flexShrink: 1,
  },
  input: {
    fontFamily: Typography.body.fontFamily,
    fontSize: Typography.body.fontSize,
    minHeight: 48,
    borderWidth: 1,
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.md,
  },
  multiline: {
    minHeight: 120,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.sm,
    textAlignVertical: 'top',
  },
  statTile: {
    flexGrow: 1,
    flexBasis: '45%',
    gap: Spacing.xs,
  },
  statTileWide: {
    flexBasis: '100%',
  },
  statValue: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  statNumber: {
    flexShrink: 1,
  },
  description: {
    fontStyle: 'italic',
  },
  divider: {
    height: 1,
    marginVertical: Spacing.sm,
  },
  progressTrack: {
    height: 8,
    borderRadius: Radius.pill,
    overflow: 'hidden',
  },
  progressGoal: {
    height: '100%',
  },
  progressFill: {
    height: '100%',
    borderRadius: Radius.pill,
  },
});
