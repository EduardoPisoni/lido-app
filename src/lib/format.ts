import type { Metric } from '@/db/stats-math';

const numberFormat = new Intl.NumberFormat('pt-BR');

/** 1234 vira "1.234". */
export function formatNumber(n: number): string {
  return numberFormat.format(n);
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
