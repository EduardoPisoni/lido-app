/**
 * Animações de preenchimento que começam quando o elemento aparece na tela pela
 * primeira vez ao rolar. Com "reduzir movimento" ligado no celular, nada anima.
 */
import { useIsFocused } from 'expo-router';
import { createContext, use, type ReactNode } from 'react';
import { StyleSheet, View, type ScrollViewProps } from 'react-native';
import Animated, {
  Easing,
  measure,
  useAnimatedReaction,
  useAnimatedRef,
  useAnimatedStyle,
  useScrollOffset,
  useSharedValue,
  withTiming,
  type AnimatedRef,
  type SharedValue,
} from 'react-native-reanimated';

import { Radius } from '@/theme';

const FILL_MS = 900;
/** Parte do elemento que precisa estar à vista para a animação começar. */
const MIN_VISIBLE = 0.6;

type Reveal = {
  content: AnimatedRef<View>;
  offset: SharedValue<number>;
  viewHeight: SharedValue<number>;
  /** Muda quando o conteúdo cresce ou encolhe, o que pode trazer um elemento para a tela. */
  contentHeight: SharedValue<number>;
};

const RevealContext = createContext<Reveal | null>(null);

/** ScrollView que permite aos elementos de dentro saber quando apareceram (ver `useRevealed`). */
export function RevealScrollView({
  children,
  contentContainerStyle,
  ...rest
}: Omit<ScrollViewProps, 'ref' | 'horizontal'> & { children: ReactNode }) {
  const scroll = useAnimatedRef<Animated.ScrollView>();
  const content = useAnimatedRef<View>();
  const offset = useScrollOffset(scroll);
  const viewHeight = useSharedValue(0);
  const contentHeight = useSharedValue(0);

  return (
    <RevealContext value={{ content, offset, viewHeight, contentHeight }}>
      <Animated.ScrollView
        ref={scroll}
        onLayout={(e) => viewHeight.set(e.nativeEvent.layout.height)}
        {...rest}>
        <View
          ref={content}
          collapsable={false}
          onLayout={(e) => contentHeight.set(e.nativeEvent.layout.height)}
          style={contentContainerStyle}>
          {children}
        </View>
      </Animated.ScrollView>
    </RevealContext>
  );
}

/**
 * `revealed` vira `true` na primeira vez que o elemento aparece (a maior parte
 * dele), com a tela aberta, e não volta atrás. O elemento precisa receber `ref` e `onLayout`.
 * Fora de uma `RevealScrollView`, vale a partir de quando a tela abre.
 */
function useRevealed() {
  const reveal = use(RevealContext);
  const focused = useIsFocused();
  const ref = useAnimatedRef<View>();
  const layouts = useSharedValue(0);
  const revealed = useSharedValue(false);

  const content = reveal?.content;
  const offset = reveal?.offset;
  const viewHeight = reveal?.viewHeight;
  const contentHeight = reveal?.contentHeight;

  useAnimatedReaction(
    // Lê tudo o que pode trazer o elemento para a tela, para conferir de novo a cada mudança.
    () => ({
      layouts: layouts.value,
      top: offset?.value ?? 0,
      height: viewHeight?.value ?? 0,
      contentHeight: contentHeight?.value ?? 0,
    }),
    ({ top, height }) => {
      if (revealed.value || !focused) return;
      if (!content) {
        revealed.value = true;
        return;
      }
      if (height === 0) return;
      const element = measure(ref);
      const container = measure(content);
      if (!element || !container) return;
      // Posição dentro do conteúdo: não depende de a medida já refletir a rolagem.
      const start = element.pageY - container.pageY;
      const visible = Math.min(start + element.height, top + height) - Math.max(start, top);
      // Um elemento maior que a tela conta a partir do que cabe nela.
      if (visible >= Math.min(element.height, height) * MIN_VISIBLE) revealed.value = true;
    },
    [focused, content, offset, viewHeight, contentHeight],
  );

  return { ref, revealed, focused, onLayout: () => layouts.set(layouts.get() + 1) };
}

/**
 * Preenchimento de uma barra horizontal, para dentro de um trilho com
 * `overflow: 'hidden'`. Enche na primeira vez que aparece e, depois, vai do valor
 * antigo ao novo.
 */
export function AnimatedFill({ pct, color }: { pct: number; color: string }) {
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
    <View ref={ref} collapsable={false} onLayout={onLayout} style={styles.full}>
      <Animated.View style={[styles.full, styles.pill, { backgroundColor: color }, style]} />
    </View>
  );
}

/**
 * Relógio de uma animação de entrada com várias peças (as colunas de um gráfico):
 * vai de 0 a 1 quando o elemento aparece. Cada peça usa `staggered` para a sua vez.
 */
export function useEntrance() {
  const { ref, revealed, onLayout } = useRevealed();
  const clock = useSharedValue(0);

  useAnimatedReaction(
    () => revealed.value,
    (now, before) => {
      if (now && !before) {
        clock.value = withTiming(1, { duration: FILL_MS, easing: Easing.linear });
      }
    },
  );

  return { ref, onLayout, clock };
}

/**
 * Quanto (0 a 1) a peça já entrou. `order` vai de 0 (a primeira) a 1 (a última):
 * a última começa na metade do tempo, e todas desaceleram no fim.
 */
export function staggered(clock: number, order: number): number {
  'worklet';
  const progress = Math.max(0, Math.min(1, clock * 2 - order));
  return 1 - (1 - progress) ** 3;
}

const styles = StyleSheet.create({
  full: { height: '100%' },
  pill: { borderRadius: Radius.pill },
});
