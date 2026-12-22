import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect } from 'react';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

/** Duração de um balanço de um lado ao outro. */
const SWAY_MS = 1200;
/** Duração de uma subida (ou descida) da chama. */
const RISE_MS = 800;
const MAX_SWAY_DEG = 6;
const MAX_RISE = 0.06;

/**
 * Ícone de chama que tremula sem parar: a base fica parada e a ponta balança
 * de um lado para o outro e sobe um pouco, como fogo. Com "reduzir movimento"
 * ligado no celular, fica parado.
 */
export function FlickeringFlame({ size, color }: { size: number; color: string }) {
  const reduceMotion = useReducedMotion();
  // Duas ondas suaves com ritmos diferentes, para o movimento não parecer mecânico:
  // a ponta balança de um lado para o outro (-1 a 1) e a chama sobe e desce (0 a 1).
  const sway = useSharedValue(0);
  const rise = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) return;
    const ease = Easing.inOut(Easing.sin);
    // Começa do meio até um lado; depois vai e volta entre os dois lados sem parar.
    sway.value = withSequence(
      withTiming(1, { duration: SWAY_MS / 2, easing: ease }),
      withRepeat(withTiming(-1, { duration: SWAY_MS, easing: ease }), -1, true),
    );
    rise.value = withRepeat(withTiming(1, { duration: RISE_MS, easing: ease }), -1, true);
    return () => {
      cancelAnimation(sway);
      cancelAnimation(rise);
    };
  }, [sway, rise, reduceMotion]);

  const style = useAnimatedStyle(() => ({
    // Tudo parte da base: ela fica parada e só a ponta da chama se mexe.
    transformOrigin: 'bottom',
    transform: [
      // Inclina a ponta para os lados, sem tirar a base do lugar.
      { skewX: `${sway.value * MAX_SWAY_DEG}deg` },
      // A ponta sobe e desce um pouco.
      { scaleY: 1 + rise.value * MAX_RISE },
    ],
  }));

  return (
    <Animated.View style={style}>
      <Ionicons name="flame" size={size} color={color} />
    </Animated.View>
  );
}
