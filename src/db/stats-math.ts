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

/** Dias de `from` até `to`, contando os dois (o mesmo dia dá 1). */
export function daysInclusive(from: string, to: string): number {
  return Math.round((toUtc(to) - toUtc(from)) / DAY_MS) + 1;
}

export type FinishForecast = {
  remainingPages: number;
  /** Dias até terminar no ritmo desta leitura; `null` sem leitura registrada para medir. */
  days: number | null;
};

/**
 * Quanto falta para terminar o livro. O ritmo é o desta leitura: páginas lidas
 * divididas pelos dias desde a primeira sessão até hoje, contando os dias sem
 * leitura. Assim a previsão não promete mais do que a pessoa costuma ler.
 */
export function forecastFinish(
  reading: {
    totalPages: number | null;
    currentPage: number;
    pagesRead: number;
    firstDay: string | null;
  },
  today: string,
): FinishForecast | null {
  if (reading.totalPages === null) return null;
  const remainingPages = Math.max(0, reading.totalPages - reading.currentPage);
  if (reading.pagesRead <= 0 || reading.firstDay === null) return { remainingPages, days: null };

  const elapsed = Math.max(1, daysInclusive(reading.firstDay, today));
  const pace = reading.pagesRead / elapsed;
  return { remainingPages, days: Math.ceil(remainingPages / pace) };
}

/**
 * Comparação com a meta do ano, supondo um ritmo constante: até hoje, o
 * esperado seria a meta vezes a fração do ano que passou. Devolve quantos
 * livros faltam para alcançar esse esperado (0 = no ritmo ou à frente).
 */
export function booksBehindGoal(booksRead: number, target: number, today: string): number {
  const year = today.slice(0, 4);
  const daysInYear = daysInclusive(`${year}-01-01`, `${year}-12-31`);
  const elapsed = daysInclusive(`${year}-01-01`, today);
  const expected = Math.floor((target * elapsed) / daysInYear);
  return Math.max(0, expected - booksRead);
}

export type GenreCount = { genre: string; count: number };

/**
 * Gêneros mais frequentes. Cada item da lista são os gêneros de um livro; um
 * livro com dois gêneros conta nos dois, mas só uma vez em cada.
 */
export function topGenres(
  bookGenres: string[][],
  label: (genre: string) => string,
  limit = 5,
): GenreCount[] {
  const counts = new Map<string, number>();
  for (const genres of bookGenres) {
    for (const genre of new Set(genres.map(label))) {
      if (genre) counts.set(genre, (counts.get(genre) ?? 0) + 1);
    }
  }
  return [...counts]
    .map(([genre, count]) => ({ genre, count }))
    .sort((a, b) => b.count - a.count || a.genre.localeCompare(b.genre, 'pt-BR'))
    .slice(0, limit);
}

export type ReadingPace = {
  /** Páginas por dia em que houve leitura */
  pagesPerDay: number | null;
  /** Páginas por sessão, só das sessões com página (audiobooks não contam) */
  pagesPerSession: number | null;
  /** Minutos por sessão, só das sessões com duração registrada */
  minutesPerSession: number | null;
};

export function readingPace(summary: {
  pagesRead: number;
  minutesRead: number;
  pagedDays: number;
  pagedSessions: number;
  timedSessions: number;
}): ReadingPace {
  const ratio = (total: number, count: number) =>
    count > 0 && total > 0 ? total / count : null;
  return {
    pagesPerDay: ratio(summary.pagesRead, summary.pagedDays),
    pagesPerSession: ratio(summary.pagesRead, summary.pagedSessions),
    minutesPerSession: ratio(summary.minutesRead, summary.timedSessions),
  };
}
