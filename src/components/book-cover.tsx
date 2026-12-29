import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { Platform, StyleSheet, View, type ViewStyle } from 'react-native';

import type { CoverColor } from '@/db/schema';
import { Radius, useColors } from '@/theme';
import { COVER_COLORS } from '@/theme/cover-colors';

const SIZES = {
  small: { width: 48, height: 72 },
  large: { width: 96, height: 144 },
};

/**
 * Quanto do livro já foi lido (0 a 1), para a capa ganhar cor. Só para livros em
 * leitura com total de páginas; nos outros casos a capa fica colorida.
 */
export function coverProgress(book: {
  status: string;
  currentPage: number;
  totalPages: number | null;
}): number | undefined {
  return book.status === 'reading' ? pageProgress(book) : undefined;
}

/** Como `coverProgress`, para listas que só têm livros em leitura. */
export function pageProgress(book: {
  currentPage: number;
  totalPages: number | null;
}): number | undefined {
  if (!book.totalPages) return undefined;
  return Math.max(0, Math.min(1, book.currentPage / book.totalPages));
}

/**
 * Se a cor da capa já mostra o progresso, o que dispensa a barra. Precisa haver
 * capa, e o iOS não aplica `grayscale`.
 */
export function coverShowsProgress(url: string | null): boolean {
  return url !== null && Platform.OS === 'android';
}

/**
 * Filtro que deixa a imagem inteira em preto e branco e devolve a cor aos poucos,
 * conforme a leitura avança. Usado no fundo desfocado da página do livro; a capa
 * nítida enche de baixo para cima (veja `BookCover`).
 * Só no Android: o iOS não aplica `grayscale` (lá a imagem fica colorida).
 */
export function grayscaleStyle(
  progress: number | undefined,
): Pick<ViewStyle, 'filter'> | undefined {
  if (progress === undefined || progress >= 1 || Platform.OS !== 'android') return undefined;
  return { filter: [{ grayscale: 1 - progress }] };
}

/**
 * Capa do livro, com um ícone no lugar enquanto carrega ou quando não há capa.
 * `color` pinta o fundo desse ícone, para os livros sem imagem.
 * `width` substitui o tamanho padrão (a altura segue a proporção 2:3).
 * `progress` (0 a 1) é o quanto já foi lido: a cor sobe de baixo para cima, como
 * um copo enchendo, e o que falta ler fica em preto e branco (só no Android).
 */
export function BookCover({
  url,
  color = null,
  size = 'small',
  width,
  progress,
}: {
  url: string | null;
  color?: CoverColor | null;
  size?: keyof typeof SIZES;
  width?: number;
  progress?: number;
}) {
  const colors = useColors();
  const dimensions = width ? { width, height: width * 1.5 } : SIZES[size];
  // Parte de cima da capa, ainda não lida.
  const unread =
    progress === undefined || Platform.OS !== 'android' ? 0 : dimensions.height * (1 - progress);
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.frame, dimensions, { backgroundColor: color ? COVER_COLORS[color].hex : colors.border }]}>
      <Ionicons
        name="book-outline"
        size={dimensions.width / 2}
        color={color ? '#FFFFFF' : colors.textSecondary}
      />
      {url ? (
        <Image
          source={url}
          recyclingKey={url}
          contentFit="cover"
          style={StyleSheet.absoluteFill}
        />
      ) : null}
      {url && unread > 0 ? (
        // Cópia em cinza no tamanho da capa inteira, cortada na altura não lida.
        <View style={[styles.unread, { height: unread }]}>
          <Image source={url} recyclingKey={url} contentFit="cover" style={dimensions} />
        </View>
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
  unread: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    overflow: 'hidden',
    filter: [{ grayscale: 1 }],
  },
});
