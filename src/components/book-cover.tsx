import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Radius, useColors } from '@/theme';

type Props = {
  uri: string | null;
  /** Largura em pontos. A altura segue a proporção de um livro (2:3). */
  width?: number;
};

/** Capa do livro, com um marcador neutro quando não há imagem. */
export function BookCover({ uri, width = 48 }: Props) {
  const colors = useColors();
  const [failed, setFailed] = useState(false);
  const size = { width, height: Math.round(width * 1.5) };

  if (!uri || failed) {
    return (
      <View
        style={[styles.cover, size, { backgroundColor: colors.border }]}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants">
        <Ionicons name="book-outline" size={width * 0.45} color={colors.textSecondary} />
      </View>
    );
  }

  return (
    <Image
      source={{ uri }}
      style={[styles.cover, size, { backgroundColor: colors.border }]}
      contentFit="cover"
      transition={150}
      onError={() => setFailed(true)}
      accessibilityIgnoresInvertColors
    />
  );
}

const styles = StyleSheet.create({
  cover: {
    borderRadius: Radius.sm / 2,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
