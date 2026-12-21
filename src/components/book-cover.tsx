import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { Radius, useColors } from '@/theme';

const SIZES = {
  small: { width: 48, height: 72 },
  large: { width: 96, height: 144 },
};

/**
 * Capa do livro, com um ícone no lugar enquanto carrega ou quando não há capa.
 * `width` substitui o tamanho padrão (a altura segue a proporção 2:3).
 */
export function BookCover({
  url,
  size = 'small',
  width,
}: {
  url: string | null;
  size?: keyof typeof SIZES;
  width?: number;
}) {
  const colors = useColors();
  const dimensions = width ? { width, height: width * 1.5 } : SIZES[size];
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.frame, dimensions, { backgroundColor: colors.border }]}>
      <Ionicons name="book-outline" size={dimensions.width / 2} color={colors.textSecondary} />
      {url ? (
        <Image
          source={url}
          recyclingKey={url}
          contentFit="cover"
          style={StyleSheet.absoluteFill}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.sm / 2,
    overflow: 'hidden',
  },
});
