/**
 * Paleta do Lido (Versão A do protótipo visual).
 *
 * Regra importante: não usar vermelho como cor de dados. Vermelho remete a
 * erro, principalmente em gráficos. Para destaque em gráficos use `accent`.
 * Exceções: `trendDown`, no texto das comparações negativas com o ano anterior,
 * sempre junto do sinal de menos; e o status "Quero ler", sempre junto do
 * ícone e do nome (a cor nunca é a única pista).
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
  /** Brilho verde em volta de um botão em destaque (resumo do ano em Estatísticas) */
  primaryGlow: string;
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
  /** Estrelas que faltam para a nota máxima: preenchidas, mas apagadas nos dois temas */
  starEmpty: string;
  /** Texto na cor de destaque (com contraste suficiente) */
  accentText: string;
  /** Fundo amarelo-claro de avisos que pedem atenção ou destaque (sequência e ano novo em Hoje) */
  accentSoft: string;
  /** Brilho em volta desses avisos */
  accentGlow: string;
  /** Ações que apagam dados (botões de excluir). Nunca usar em dados ou gráficos. */
  danger: string;
  /** Texto sobre `danger` */
  onDanger: string;
  /** Tons do mapa de calor, do vazio (0) ao mais intenso (4) */
  heatmap: readonly [string, string, string, string, string];
  /**
   * Status de leitura. Lido é o verde do app (o status mais importante); Lendo,
   * amarelo; Quero ler, vermelho; Abandonado, cinza.
   * - `status`: ícones sobre fundo claro ou escuro (contraste mínimo de 3:1)
   * - `statusFill`: preenchimento do triângulo no canto da capa
   * - `statusOnFill`: ícone dentro do triângulo
   */
  status: StatusColors;
  statusFill: StatusColors;
  statusOnFill: StatusColors;
};

type StatusColors = { reading: string; want_to_read: string; read: string; abandoned: string };

export const Colors: { light: Palette; dark: Palette } = {
  light: {
    background: '#F7F3EC',
    surface: '#FFFDF8',
    border: '#E6DFD3',
    text: '#1E2422',
    textSecondary: '#6B6A64',
    primary: '#1F5F5B',
    onPrimary: '#FFFFFF',
    primaryGlow: 'rgba(31, 95, 91, 0.45)',
    primaryLight: '#5E9C96',
    chartLow: '#C4C0B8',
    trendUp: '#2F7D4A',
    trendDown: '#C0392B',
    accent: '#E0A243',
    starEmpty: '#D6D1C8',
    accentText: '#8A5A12',
    accentSoft: '#FDF1DC',
    accentGlow: 'rgba(224, 162, 67, 0.55)',
    danger: '#B3261E',
    onDanger: '#FFFFFF',
    heatmap: ['#ECE6DA', '#93B9B4', '#6C9D98', '#457F7A', '#1F5F5B'],
    status: { read: '#1F5F5B', reading: '#B7791F', want_to_read: '#C0392B', abandoned: '#6B6A64' },
    statusFill: {
      read: '#1F5F5B',
      reading: '#E0A243',
      want_to_read: '#C0392B',
      abandoned: '#7A7770',
    },
    statusOnFill: {
      read: '#FFFFFF',
      reading: '#1E2422',
      want_to_read: '#FFFFFF',
      abandoned: '#FFFFFF',
    },
  },
  dark: {
    background: '#1C1C1E',
    surface: '#262628',
    border: '#343437',
    text: '#F2EEE6',
    textSecondary: '#A8A49C',
    primary: '#7DC0B8',
    onPrimary: '#10201E',
    primaryGlow: 'rgba(125, 192, 184, 0.45)',
    primaryLight: '#B9E0DB',
    chartLow: '#8A8680',
    trendUp: '#8FD19E',
    trendDown: '#F2A8A3',
    accent: '#E0A243',
    starEmpty: '#4A4A4E',
    accentText: '#E8B865',
    // No escuro, um amarelo claro ofuscaria: fica um tom quente e escuro, com o mesmo brilho.
    accentSoft: '#3A3122',
    accentGlow: 'rgba(224, 162, 67, 0.45)',
    danger: '#F2B8B5',
    onDanger: '#601410',
    heatmap: ['#343437', '#446F6A', '#568A84', '#69A59E', '#7DC0B8'],
    status: { read: '#7DC0B8', reading: '#E0A243', want_to_read: '#EF6F67', abandoned: '#A8A49C' },
    statusFill: {
      read: '#7DC0B8',
      reading: '#E0A243',
      want_to_read: '#EF6F67',
      abandoned: '#A8A49C',
    },
    statusOnFill: {
      read: '#10201E',
      reading: '#1C1C1E',
      want_to_read: '#1C1C1E',
      abandoned: '#1C1C1E',
    },
  },
};

export type ColorName = Exclude<
  keyof Palette,
  'heatmap' | 'status' | 'statusFill' | 'statusOnFill'
>;
