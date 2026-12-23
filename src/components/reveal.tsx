/**
 * Avisa quando um elemento aparece na tela pela primeira vez ao rolar.
 */
import { useIsFocused } from 'expo-router';
import { createContext, use, type ReactNode } from 'react';
import { View, type ScrollViewProps } from 'react-native';
import Animated, {
  measure,
  useAnimatedReaction,
  useAnimatedRef,
  useScrollOffset,
  useSharedValue,
  type AnimatedRef,
  type SharedValue,
} from 'react-native-reanimated';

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
 * `revealed` vira `true` na primeira vez que o elemento aparece inteiro, com a
 * tela aberta, e não volta atrás. O elemento precisa receber `ref` e `onLayout`.
 * Fora de uma `RevealScrollView`, vale a partir de quando a tela abre.
 */
export function useRevealed() {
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
      if (start >= top && start + element.height <= top + height) revealed.value = true;
    },
    [focused, content, offset, viewHeight, contentHeight],
  );

  return { ref, revealed, focused, onLayout: () => layouts.set(layouts.get() + 1) };
}
