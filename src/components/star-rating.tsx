import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, View } from 'react-native';

import { useColors } from '@/theme';

/**
 * Nota de 1 a 5 em estrelas. Tocar na estrela da nota atual tira a nota.
 * Para o leitor de tela, funciona como um controle ajustável (deslizar para
 * cima ou para baixo muda a nota).
 */
export function StarRating({
  value,
  onChange,
}: {
  value: number | null;
  onChange: (value: number | null) => void;
}) {
  const colors = useColors();
  const rating = value ?? 0;

  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel="Nota"
      accessibilityValue={{ text: rating ? `${rating} de 5` : 'Sem nota' }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(event) => {
        if (event.nativeEvent.actionName === 'increment') onChange(Math.min(5, rating + 1));
        if (event.nativeEvent.actionName === 'decrement') onChange(rating > 1 ? rating - 1 : null);
      }}
      style={styles.row}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Pressable
          key={star}
          hitSlop={4}
          onPress={() => onChange(star === value ? null : star)}
          style={styles.star}>
          <Ionicons
            name={star <= rating ? 'star' : 'star-outline'}
            size={32}
            color={star <= rating ? colors.accent : colors.textSecondary}
          />
        </Pressable>
      ))}
    </View>
  );
}

/** A nota em estrelas pequenas, só para mostrar. */
export function Stars({ value }: { value: number }) {
  const colors = useColors();
  return (
    <View accessible accessibilityLabel={`Nota ${value} de 5`} style={styles.small}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Ionicons
          key={star}
          name={star <= value ? 'star' : 'star-outline'}
          size={14}
          color={star <= value ? colors.accent : colors.textSecondary}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  small: { flexDirection: 'row', gap: 2 },
  star: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
