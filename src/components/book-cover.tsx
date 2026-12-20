import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { Radius, useColors } from '@/theme';

const SIZES = {
  small: { width: 48, height: 72 },
  large: { width: 96, height: 144 },
};

/** Capa do livro, com um ícone no lugar enquanto carrega ou quando não há capa. */
export function BookCover({
  url,
  size = 'small',
}: {
  url: string | null;
  size?: keyof typeof SIZES;
}) {
  const colors = useColors();
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.frame, SIZES[size], { backgroundColor: colors.border }]}>
      <Ionicons name="book-outline" size={SIZES[size].width / 2} color={colors.textSecondary} />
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
