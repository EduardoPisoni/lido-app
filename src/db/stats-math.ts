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

/** Tamanho do período do "ritmo do último mês", em dias, contando hoje. */
export const RECENT_DAYS = 30;

/** Período da média usada na expectativa de leitura: um ano inteiro, contando hoje. */
export const YEAR_DAYS = 365;

/** Dia que fica `days` dias antes de `day`. */
export function daysBefore(day: string, days: number): string {
  return fromUtc(toUtc(day) - days * DAY_MS);
}

/**
 * Média de páginas por dia nos últimos `periodDays` dias, contando os dias sem
 * leitura. Quem começou a registrar há menos tempo tem a conta feita desde a
 * primeira sessão, para os dias antes do app não baixarem a média. Devolve
 * `null` se não houve página lida no período.
 */
export function recentPagesPerDay(
  pagesRead: number,
  firstDay: string | null,
  today: string,
  periodDays: number = RECENT_DAYS,
): number | null {
  if (pagesRead <= 0 || firstDay === null) return null;
  const days = Math.min(periodDays, Math.max(1, daysInclusive(firstDay, today)));
  return pagesRead / days;
}

export type BookGoal = {
  pagesPerDay: number | null;
  /** Prazo em dias, contado do começo da leitura */
  days: number | null;
  /** Prazo numa data (AAAA-MM-DD), incluída. Usa-se este ou `days`, nunca os dois. */
  until: string | null;
};

export type BookGoalPlan = {
  /** Páginas por dia: as da meta ou, só com prazo, as necessárias para cumpri-lo */
  pagesPerDay: number | null;
  /**
   * Dias: os da meta, os que restam até a data ou, só com páginas por dia, os que
   * faltam para terminar. `null` com a data vencida.
   */
  days: number | null;
  /** Páginas para ler hoje. `null` antes de começar ou sem como calcular. */
  todayTarget: number | null;
  /** Páginas por dia que o prazo exige a partir de hoje. `null` sem prazo ou com ele vencido. */
  requiredPerDay: number | null;
  /**
   * Prazo em andamento. `null` sem prazo ou, com o prazo em dias, antes de começar.
   * `dayNumber` só existe no prazo em dias.
   */
  deadline: { day: string; dayNumber: number | null; late: boolean } | null;
};

/**
 * Situação da meta de um livro. O prazo conta do dia em que a leitura começou,
 * que é o dia 1; `startDay` nulo quer dizer que ela ainda não começou. Um prazo
 * numa data não depende do começo.
 *
 * O que falta é medido no começo do dia, sem as páginas de hoje: assim a meta de
 * hoje não diminui à medida que a pessoa lê.
 */
export function bookGoalPlan(
  goal: BookGoal,
  reading: {
    totalPages: number | null;
    currentPage: number;
    pagesToday: number;
    startDay: string | null;
  },
  today: string,
): BookGoalPlan {
  const { totalPages, startDay } = reading;
  const started = startDay !== null;
  const remaining =
    totalPages === null
      ? null
      : started
        ? Math.max(0, totalPages - Math.max(0, reading.currentPage - reading.pagesToday))
        : totalPages;

  const dayNumber = started ? Math.max(1, daysInclusive(startDay, today)) : 1;
  const daysLeft =
    goal.until !== null
      ? daysInclusive(today, goal.until)
      : goal.days !== null
        ? goal.days - dayNumber + 1
        : null;
  const requiredPerDay =
    remaining === null || daysLeft === null || daysLeft < 1
      ? null
      : Math.ceil(remaining / daysLeft);

  const pagesPerDay = goal.pagesPerDay ?? requiredPerDay;
  const days =
    goal.until !== null
      ? daysLeft !== null && daysLeft >= 1
        ? daysLeft
        : null
      : (goal.days ??
        (remaining === null || goal.pagesPerDay === null
          ? null
          : Math.ceil(remaining / goal.pagesPerDay)));
  const todayTarget =
    !started || pagesPerDay === null ? null : Math.min(pagesPerDay, remaining ?? pagesPerDay);

  return {
    pagesPerDay,
    days,
    todayTarget: todayTarget === 0 ? null : todayTarget,
    requiredPerDay,
    deadline:
      goal.until !== null && daysLeft !== null
        ? { day: goal.until, dayNumber: null, late: daysLeft < 1 }
        : started && goal.days !== null && daysLeft !== null
          ? { day: daysBefore(startDay, 1 - goal.days), dayNumber, late: daysLeft < 1 }
          : null,
  };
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
 * Comparação com a meta, supondo um ritmo constante: até hoje, o esperado seria
 * a meta vezes a fração do período que passou. Devolve quantos
 * livros faltam para alcançar esse esperado (0 = no ritmo ou à frente).
 */
export function booksBehindGoal(
  booksRead: number,
  goal: { startsOn: string; endsOn: string; booksTarget: number },
  today: string,
): number {
  const totalDays = daysInclusive(goal.startsOn, goal.endsOn);
  const elapsed = daysInclusive(goal.startsOn, today);
  const expected = Math.floor((goal.booksTarget * elapsed) / totalDays);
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

export type AuthorCount = { author: string; count: number };

/**
 * Autores com mais livros. Cada item da lista são os autores de um livro. Junta
 * grafias que só mudam em acentos e maiúsculas, com o nome como apareceu primeiro.
 */
export function topAuthors(bookAuthors: string[][], limit = 5): AuthorCount[] {
  const counts = new Map<string, AuthorCount>();
  for (const authors of bookAuthors) {
    const names = new Map(authors.map((name) => [authorKey(name), name.trim()]));
    for (const [key, author] of names) {
      if (!key) continue;
      const found = counts.get(key);
      if (found) found.count += 1;
      else counts.set(key, { author, count: 1 });
    }
  }
  return [...counts.values()]
    .sort((a, b) => b.count - a.count || a.author.localeCompare(b.author, 'pt-BR'))
    .slice(0, limit);
}

const authorKey = (name: string) =>
  name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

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

/** Uma leitura que acabou: terminada ou abandonada. */
export type EndedReading = {
  status: 'read' | 'abandoned';
  genres: string[];
  /** Maior página registrada nas sessões; null sem sessão com página */
  stopPage: number | null;
  totalPages: number | null;
};

export type AbandonCount = {
  /** Leituras terminadas ou abandonadas */
  ended: number;
  abandoned: number;
  /** abandoned / ended */
  rate: number;
  /**
   * Em que fração do livro (0 a 1) a pessoa costuma parar, na média das
   * abandonadas com página e total de páginas. null se nenhuma tiver.
   */
  stopShare: number | null;
};

export type GenreAbandon = AbandonCount & { genre: string };

export type AbandonStats = { overall: AbandonCount; genres: GenreAbandon[] };

/**
 * Quanto a pessoa abandona, no geral e por gênero. Só entram gêneros com algum
 * abandono, do que tem mais abandonos para o que tem menos (no empate, a maior
 * taxa). Como em `topGenres`, um livro com dois gêneros conta nos dois.
 */
export function abandonStats(
  ended: EndedReading[],
  label: (genre: string) => string,
  limit = 5,
): AbandonStats {
  const byGenre = new Map<string, EndedReading[]>();
  for (const reading of ended) {
    for (const genre of new Set(reading.genres.map(label))) {
      if (!genre) continue;
      const list = byGenre.get(genre) ?? [];
      list.push(reading);
      byGenre.set(genre, list);
    }
  }
  const genres = [...byGenre]
    .map(([genre, readings]) => ({ genre, ...countAbandon(readings) }))
    .filter((g) => g.abandoned > 0)
    .sort(
      (a, b) =>
        b.abandoned - a.abandoned || b.rate - a.rate || a.genre.localeCompare(b.genre, 'pt-BR'),
    )
    .slice(0, limit);
  return { overall: countAbandon(ended), genres };
}

function countAbandon(readings: EndedReading[]): AbandonCount {
  const abandoned = readings.filter((r) => r.status === 'abandoned');
  const shares = abandoned
    .filter((r) => r.stopPage !== null && r.totalPages !== null && r.totalPages > 0)
    .map((r) => Math.min(1, r.stopPage! / r.totalPages!));
  return {
    ended: readings.length,
    abandoned: abandoned.length,
    rate: readings.length > 0 ? abandoned.length / readings.length : 0,
    stopShare: shares.length > 0 ? shares.reduce((a, b) => a + b, 0) / shares.length : null,
  };
}

/** Uma sessão com os gêneros do livro, para o ritmo por gênero. */
export type GenreSession = {
  genres: string[];
  /** Dia local (AAAA-MM-DD) */
  day: string;
  /** Páginas lidas; null em sessões sem página (audiobooks) */
  pages: number | null;
};

/** Uma leitura terminada, com o dia em que começou (ou da primeira sessão). */
export type FinishedSpan = { genres: string[]; startDay: string | null; finishedOn: string };

export type GenrePace = {
  genre: string;
  /** Sessões com página */
  sessions: number;
  pagesPerSession: number | null;
  /** Páginas por dia em que houve leitura de livro deste gênero */
  pagesPerDay: number | null;
  /** Livros terminados com início conhecido */
  finished: number;
  /**
   * Dias do início ao término, contando os dois, no livro do meio (mediana):
   * um livro esquecido por meses na mesa não puxa a conta.
   */
  daysToFinish: number | null;
};

/**
 * Ritmo de leitura em cada gênero. Ficam os gêneros com mais sessões (os mais
 * lidos); um livro com dois gêneros conta nos dois.
 */
export function genrePace(
  sessions: GenreSession[],
  finished: FinishedSpan[],
  label: (genre: string) => string,
  limit = 5,
): GenrePace[] {
  type Acc = { pages: number; sessions: number; days: Set<string>; spans: number[] };
  const acc = new Map<string, Acc>();
  const get = (genre: string) => {
    let a = acc.get(genre);
    if (!a) acc.set(genre, (a = { pages: 0, sessions: 0, days: new Set(), spans: [] }));
    return a;
  };
  const labels = (genres: string[]) => [...new Set(genres.map(label))].filter(Boolean);

  for (const s of sessions) {
    if (s.pages === null) continue;
    for (const genre of labels(s.genres)) {
      const a = get(genre);
      a.pages += s.pages;
      a.sessions += 1;
      a.days.add(s.day);
    }
  }
  for (const f of finished) {
    if (f.startDay === null || f.startDay > f.finishedOn) continue;
    const days = daysInclusive(f.startDay, f.finishedOn);
    for (const genre of labels(f.genres)) get(genre).spans.push(days);
  }

  return [...acc]
    .map(([genre, a]) => ({
      genre,
      sessions: a.sessions,
      pagesPerSession: a.sessions > 0 && a.pages > 0 ? a.pages / a.sessions : null,
      pagesPerDay: a.days.size > 0 && a.pages > 0 ? a.pages / a.days.size : null,
      finished: a.spans.length,
      daysToFinish: median(a.spans),
    }))
    .filter((g) => g.pagesPerSession !== null || g.daysToFinish !== null)
    .sort(
      (a, b) =>
        b.sessions - a.sessions || b.finished - a.finished || a.genre.localeCompare(b.genre, 'pt-BR'),
    )
    .slice(0, limit);
}

function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}
