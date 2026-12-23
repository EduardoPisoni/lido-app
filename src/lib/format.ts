import type { Metric } from '@/db/stats-math';

const numberFormat = new Intl.NumberFormat('pt-BR');

/** 1234 vira "1.234". */
export function formatNumber(n: number): string {
  return numberFormat.format(n);
}

/** Média com uma casa decimal só abaixo de 10: 4.26 vira "4,3" e 23.4 vira "23". */
export function formatAverage(n: number): string {
  return formatNumber(n < 10 ? Math.round(n * 10) / 10 : Math.round(n));
}

/** 95 vira "1h 35min". */
export function formatMinutes(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest} min`;
  return rest === 0 ? `${formatNumber(hours)}h` : `${formatNumber(hours)}h ${rest}min`;
}

export function formatPages(pages: number): string {
  return `${formatNumber(pages)} ${pages === 1 ? 'página' : 'páginas'}`;
}

/** Valor curto, para caber em cima de uma barra. */
export function formatMetricShort(value: number, metric: Metric): string {
  if (metric === 'pages') return formatNumber(value);
  return value < 60 ? `${value}min` : `${formatNumber(Math.round(value / 60))}h`;
}

export function formatBooks(books: number): string {
  return `${formatNumber(books)} ${books === 1 ? 'livro' : 'livros'}`;
}

/** Deixa só os algarismos (campos numéricos). */
export function onlyDigits(text: string): string {
  return text.replace(/\D/g, '');
}

/** Coloca os dois-pontos enquanto a pessoa digita: "2030" vira "20:30". */
export function maskTime(input: string): string {
  const digits = onlyDigits(input).slice(0, 4);
  return [digits.slice(0, 2), digits.slice(2)].filter(Boolean).join(':');
}

/** Confere um horário HH:MM. Devolve null se ele não existir. */
export function parseTime(input: string): string | null {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(input) ? input : null;
}
