/**
 * Contas das estatísticas que não dependem do banco.
 *
 * Os dias são textos AAAA-MM-DD já no horário local de quem leu. As contas com
 * datas usam UTC só para não sofrer com horário de verão.
 */
export type DailyReading = { day: string; pages: number; minutes: number };

/** O que os gráficos medem. */
export type Metric = 'pages' | 'minutes';

const DAY_MS = 86_400_000;

const toUtc = (day: string) => Date.parse(`${day}T00:00:00Z`);
const fromUtc = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/** Total de cada mês (0 = janeiro ... 11 = dezembro). */
export function sumByMonth(daily: DailyReading[], metric: Metric): number[] {
  const result = new Array<number>(12).fill(0);
  for (const d of daily) result[Number(d.day.slice(5, 7)) - 1] += d[metric];
  return result;
}

/** Total de cada dia da semana (0 = domingo ... 6 = sábado). */
export function sumByWeekday(daily: DailyReading[], metric: Metric): number[] {
  const result = new Array<number>(7).fill(0);
  for (const d of daily) result[new Date(toUtc(d.day)).getUTCDay()] += d[metric];
  return result;
}

export type Streak = { length: number; start: string; end: string };

/** Maior sequência de dias seguidos com leitura. No empate, vale a mais recente. */
export function longestStreak(days: string[]): Streak | null {
  let best: Streak | null = null;
  let current: Streak | null = null;
  for (const day of [...new Set(days)].sort()) {
    current =
      current && toUtc(day) - toUtc(current.end) === DAY_MS
        ? { length: current.length + 1, start: current.start, end: day }
        : { length: 1, start: day, end: day };
    if (!best || current.length >= best.length) best = current;
  }
  return best;
}

/**
 * Semanas do mapa de calor, de domingo a sábado, de 1º de janeiro até
 * `lastDay`. Posições fora desse período ficam nulas.
 */
export function heatmapWeeks(year: number, lastDay: string): (string | null)[][] {
  const first = toUtc(`${year}-01-01`);
  const last = toUtc(lastDay);
  const weeks: (string | null)[][] = [];
  const firstSunday = first - new Date(first).getUTCDay() * DAY_MS;
  for (let sunday = firstSunday; sunday <= last; sunday += 7 * DAY_MS) {
    weeks.push(
      Array.from({ length: 7 }, (_, i) => {
        const ms = sunday + i * DAY_MS;
        return ms < first || ms > last ? null : fromUtc(ms);
      }),
    );
  }
  return weeks;
}

/** Limite superior de cada faixa de cor; acima do último é a faixa mais forte. */
export const HEAT_LIMITS: Record<Metric, readonly [number, number, number]> = {
  pages: [10, 25, 50],
  minutes: [15, 30, 60],
};

/**
 * Cor do dia no mapa: 0 (sem leitura) a 4. Um dia com leitura nunca é 0, mesmo
 * que a medida falte (audiobook não tem páginas e os minutos são opcionais).
 */
export function heatLevel(reading: DailyReading | undefined, metric: Metric): number {
  if (!reading) return 0;
  const above = HEAT_LIMITS[metric].filter((limit) => reading[metric] > limit).length;
  return 1 + above;
}
