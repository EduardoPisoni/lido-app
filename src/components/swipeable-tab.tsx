import { router } from 'expo-router';
import { useRef, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';

/** Abas na ordem da barra, com o nome do arquivo e o endereço de cada uma. */
const TABS = [
  { name: 'index', href: '/' },
  { name: 'estante', href: '/estante' },
  { name: 'estatisticas', href: '/estatisticas' },
  { name: 'metas', href: '/metas' },
] as const;

/** Quanto o dedo anda para o lado antes de o gesto valer. As listas horizontais reagem antes disso. */
const START_DISTANCE = 25;
/** Passando disto na vertical primeiro, é uma rolagem, e não uma troca de aba. */
const MAX_VERTICAL = 15;
/** Depois de o gesto valer, quanto falta andar para trocar de aba, sem esperar soltar o dedo. */
const SWITCH_DISTANCE = 10;

/**
 * Conteúdo de uma aba que vai para a aba ao lado quando a pessoa arrasta o dedo na
 * horizontal. Listas horizontais aqui dentro precisam usar a `ScrollView` do
 * react-native-gesture-handler, que fica com o gesto enquanto houver o que rolar.
 */
export function SwipeableTab({ name, children }: { name: string; children: ReactNode }) {
  const index = TABS.findIndex((tab) => tab.name === name);

  // Um arrasto troca de aba uma vez só, mesmo que o dedo continue andando.
  const switched = useRef(false);

  const switchTab = (translationX: number) => {
    if (switched.current || index === -1 || translationX === 0) return;
    switched.current = true;
    // Arrastar para a esquerda traz a aba da direita. Nas pontas, não há para onde ir.
    const next = TABS[index + (translationX < 0 ? 1 : -1)];
    if (next) router.navigate(next.href);
  };

  const pan = usePanGesture({
    runOnJS: true,
    maxPointers: 1,
    activeOffsetX: [-START_DISTANCE, START_DISTANCE],
    failOffsetY: [-MAX_VERTICAL, MAX_VERTICAL],
    onBegin: () => {
      switched.current = false;
    },
    onUpdate: ({ translationX }) => {
      if (Math.abs(translationX) >= SWITCH_DISTANCE) switchTab(translationX);
    },
    // Um arrasto muito rápido pode acabar antes de andar o resto.
    onDeactivate: ({ canceled, translationX }) => {
      if (!canceled) switchTab(translationX);
    },
  });

  return (
    <GestureDetector gesture={pan}>
      <View collapsable={false} style={styles.fill}>
        {children}
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
});
