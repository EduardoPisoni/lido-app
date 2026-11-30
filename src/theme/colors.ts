/**
 * Paleta do Lido (Versão A do protótipo visual).
 *
 * Regra importante: não usar vermelho como cor de dados. Vermelho remete a
 * erro, principalmente em gráficos. Para destaque em gráficos use `accent`.
 */

export type Palette = {
  /** Fundo das telas */
  background: string;
  /** Fundo de cartões e campos */
  surface: string;
  /** Linhas divisórias e bordas */
  border: string;
  /** Texto principal */
  text: string;
  /** Texto secundário (legendas, rótulos) */
  textSecondary: string;
  /** Cor principal: botões, aba selecionada, barras de gráfico */
  primary: string;
  /** Texto sobre `primary` */
  onPrimary: string;
  /** Destaque em gráficos e conquistas */
  accent: string;
  /** Texto na cor de destaque (com contraste suficiente) */
  accentText: string;
  /** Tons do mapa de calor, do vazio (0) ao mais intenso (4) */
  heatmap: readonly [string, string, string, string, string];
};

export const Colors: { light: Palette; dark: Palette } = {
  light: {
    background: '#F7F3EC',
    surface: '#FFFDF8',
    border: '#E6DFD3',
    text: '#1E2422',
    textSecondary: '#6B6A64',
    primary: '#1F5F5B',
    onPrimary: '#FFFFFF',
    accent: '#E0A243',
    accentText: '#8A5A12',
    heatmap: ['#ECE6DA', '#C5DAD6', '#8FB9B4', '#4F8C87', '#1F5F5B'],
  },
  dark: {
    background: '#1C1C1E',
    surface: '#262628',
    border: '#343437',
    text: '#F2EEE6',
    textSecondary: '#A8A49C',
    primary: '#7DC0B8',
    onPrimary: '#10201E',
    accent: '#E0A243',
    accentText: '#E8B865',
    heatmap: ['#2E2E31', '#2C4A47', '#3F6E69', '#5E9A93', '#7DC0B8'],
  },
};

export type ColorName = Exclude<keyof Palette, 'heatmap'>;
