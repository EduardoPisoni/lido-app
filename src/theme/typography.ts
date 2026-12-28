import { Fraunces_600SemiBold } from '@expo-google-fonts/fraunces';
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from '@expo-google-fonts/inter';
import type { TextStyle } from 'react-native';

/** Fontes carregadas no início do app (ver src/app/_layout.tsx). */
export const fontAssets = {
  Fraunces_600SemiBold,
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
};

/**
 * No Android, fontes personalizadas não aceitam `fontWeight`: cada peso é uma
 * família própria. Por isso cada estilo aponta direto para a família certa.
 */
export const Fonts = {
  title: 'Fraunces_600SemiBold',
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
} as const;

export const Typography = {
  /** Título grande de tela */
  title: { fontFamily: Fonts.title, fontSize: 30, lineHeight: 36 },
  /** Título de seção ou cartão */
  heading: { fontFamily: Fonts.title, fontSize: 20, lineHeight: 26 },
  /** Texto comum */
  body: { fontFamily: Fonts.regular, fontSize: 16, lineHeight: 24 },
  /** Texto comum com mais peso */
  bodyStrong: { fontFamily: Fonts.semibold, fontSize: 16, lineHeight: 24 },
  /** Legendas e rótulos */
  caption: { fontFamily: Fonts.medium, fontSize: 13, lineHeight: 18 },
  /** Legenda com mais peso, na mesma linha de uma legenda comum */
  captionStrong: { fontFamily: Fonts.semibold, fontSize: 13, lineHeight: 18 },
  /** Números grandes das estatísticas */
  number: { fontFamily: Fonts.bold, fontSize: 32, lineHeight: 38 },
} satisfies Record<string, TextStyle>;

export type TypographyVariant = keyof typeof Typography;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
} as const;

export const Radius = {
  sm: 8,
  md: 14,
  lg: 20,
  pill: 999,
} as const;
