import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Spacing, useColors } from '@/theme';

/** Botão flutuante "Registrar leitura", visível em todas as abas. */
export function RegisterFab() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  // Fica logo acima da barra de abas (cerca de 50pt + a área segura de baixo).
  const bottom = insets.bottom + 50 + Spacing.md;
  return (
    // Sem `Link asChild`: ele descarta estilos passados como função ao filho.
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Registrar leitura"
      onPress={() => router.push('/registrar')}
      style={({ pressed }) => [
        styles.fab,
        { bottom },
        { backgroundColor: colors.primary, shadowColor: '#000' },
        pressed && { opacity: 0.85 },
      ]}>
      <Ionicons name="add" size={30} color={colors.onPrimary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    right: Spacing.md,
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowOpacity: 0.2,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
  },
});
