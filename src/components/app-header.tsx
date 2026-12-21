import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Spacing, Typography, useColors, useIsDark } from '@/theme';

import { Text } from './ui';

const LOGO = require('../../assets/images/splash-icon.png');
const LOGO_DARK = require('../../assets/images/splash-icon-dark.png');

/**
 * Cabeçalho fixo das abas: logo à esquerda e o nome do app no centro. Fica
 * fora da rolagem e já desvia da barra de status.
 */
export function AppHeader() {
  const colors = useColors();
  const dark = useIsDark();
  const insets = useSafeAreaInsets();

  return (
    <View
      accessibilityRole="header"
      accessibilityLabel="Lido"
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
        <Text style={[styles.name, { color: colors.primary }]}>Lido</Text>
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
    justifyContent: 'center',
    paddingHorizontal: Spacing.md,
  },
  logo: { width: 32, height: 32 },
  // O nome fica centralizado na tela, não no espaço que sobra ao lado da logo.
  name: {
    ...Typography.heading,
    position: 'absolute',
    left: 0,
    right: 0,
    textAlign: 'center',
  },
});
