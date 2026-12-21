/**
 * Paleta do Lido (Versão A do protótipo visual).
 *
 * Regra importante: não usar vermelho como cor de dados. Vermelho remete a
 * erro, principalmente em gráficos. Para destaque em gráficos use `accent`.
 * Exceção: `trendDown`, no texto das comparações negativas com o ano anterior,
 * sempre junto do sinal de menos (a cor nunca é a única pista).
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
  /** Verde mais claro: coluna selecionada nos gráficos */
  primaryLight: string;
  /** Cinza neutro: menor valor nos gráficos (sem vermelho, para não parecer erro) */
  chartLow: string;
  /** Texto de comparação positiva com o ano anterior ("+3 vs. 2025") */
  trendUp: string;
  /** Texto de comparação negativa com o ano anterior ("−3 vs. 2025") */
  trendDown: string;
  /** Destaque em gráficos e conquistas */
  accent: string;
  /** Texto na cor de destaque (com contraste suficiente) */
  accentText: string;
  /** Ações que apagam dados (botões de excluir). Nunca usar em dados ou gráficos. */
  danger: string;
  /** Texto sobre `danger` */
  onDanger: string;
  /** Tons do mapa de calor, do vazio (0) ao mais intenso (4) */
  heatmap: readonly [string, string, string, string, string];
  /** Cor de cada status de leitura (ícones e selos da Estante) */
  status: { reading: string; want_to_read: string; read: string; abandoned: string };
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
    primaryLight: '#5E9C96',
    chartLow: '#C4C0B8',
    trendUp: '#2F7D4A',
    trendDown: '#C0392B',
    accent: '#E0A243',
    accentText: '#8A5A12',
    danger: '#B3261E',
    onDanger: '#FFFFFF',
    heatmap: ['#ECE6DA', '#93B9B4', '#6C9D98', '#457F7A', '#1F5F5B'],
    status: { reading: '#1F5F5B', want_to_read: '#8A5A12', read: '#45569A', abandoned: '#6B6A64' },
  },
  dark: {
    background: '#1C1C1E',
    surface: '#262628',
    border: '#343437',
    text: '#F2EEE6',
    textSecondary: '#A8A49C',
    primary: '#7DC0B8',
    onPrimary: '#10201E',
    primaryLight: '#B9E0DB',
    chartLow: '#8A8680',
    trendUp: '#8FD19E',
    trendDown: '#F2A8A3',
    accent: '#E0A243',
    accentText: '#E8B865',
    danger: '#F2B8B5',
    onDanger: '#601410',
    heatmap: ['#343437', '#446F6A', '#568A84', '#69A59E', '#7DC0B8'],
    status: { reading: '#7DC0B8', want_to_read: '#E8B865', read: '#A9B5EA', abandoned: '#A8A49C' },
  },
};

export type ColorName = Exclude<keyof Palette, 'heatmap' | 'status'>;
