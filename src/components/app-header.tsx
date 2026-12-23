import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Spacing, Typography, useColors, useIsDark } from '@/theme';

import { Text } from './ui';

const LOGO = require('../../assets/images/splash-icon.png');
const LOGO_DARK = require('../../assets/images/splash-icon-dark.png');

/**
 * Cabeçalho fixo das abas: logo à esquerda, o nome do app no centro e o
 * botão de Ajustes à direita. Fica fora da rolagem e já desvia da barra de status.
 */
export function AppHeader() {
  const colors = useColors();
  const dark = useIsDark();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.header,
        {
          paddingTop: insets.top,
          backgroundColor: colors.background,
          borderBottomColor: colors.border,
        },
      ]}>
      <View style={styles.bar}>
        <Image
          source={dark ? LOGO_DARK : LOGO}
          contentFit="contain"
          style={styles.logo}
          accessibilityIgnoresInvertColors
        />
        <Text accessibilityRole="header" style={[styles.name, { color: colors.primary }]}>
          Lido
        </Text>
        {/* Depois do nome, que ocupa a largura toda, para ficar por cima e receber o toque. */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Ajustes"
          onPress={() => router.push('/ajustes')}
          style={({ pressed }) => [styles.settings, pressed && { opacity: 0.6 }]}>
          <Ionicons name="settings-outline" size={24} color={colors.primary} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  bar: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
  },
  logo: { width: 32, height: 32 },
  // Área de toque de 44 pt; a margem alinha o ícone, e não a área, à borda do conteúdo.
  settings: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: -10,
  },
  // O nome fica centralizado na tela, não no espaço que sobra ao lado da logo.
  name: {
    ...Typography.heading,
    position: 'absolute',
    left: 0,
    right: 0,
    textAlign: 'center',
  },
});
