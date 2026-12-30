/**
 * Período de uma meta geral. O banco guarda só o primeiro e o último dia; o tipo
 * escolhido (ano, meses ou data) é reconhecido a partir deles.
 */
import { formatDateBr } from '@/db/dates';
import { daysBefore } from '@/db/stats-math';

/** Primeiro e último dia (AAAA-MM-DD), os dois incluídos. */
export type Period = { startsOn: string; endsOn: string };

export const PERIOD_KINDS = ['year', 'months', 'date'] as const;
export type PeriodKind = (typeof PERIOD_KINDS)[number];

/** O campo de meses aceita dois dígitos. */
const MAX_MONTHS = 99;

export function yearPeriod(year: number): Period {
  return { startsOn: `${year}-01-01`, endsOn: `${year}-12-31` };
}

/** Ano sugerido para uma meta nova: em dezembro, o próximo, porque o atual está acabando. */
export function suggestedGoalYear(today: string): number {
  const year = Number(today.slice(0, 4));
  return today.slice(5, 7) === '12' ? year + 1 : year;
}

/** Último dia de janeiro em que Hoje ainda deseja feliz ano novo. */
const LAST_GREETING_DAY = '01-07';

/** O ano a comemorar em `today`: de 01/01 até 07/01. Fora disso, `null`. */
export function newYearToGreet(today: string): number | null {
  return today.slice(5) <= LAST_GREETING_DAY ? Number(today.slice(0, 4)) : null;
}

/** `months` meses a partir de `startsOn`: 3 meses desde 10/01 vão até 09/04. */
export function monthsPeriod(startsOn: string, months: number): Period {
  const [year, month, day] = startsOn.split('-').map(Number);
  const target = new Date(Date.UTC(year, month - 1 + months, 1));
  // 31/01 mais um mês cai em 28/02 (ou 29), e não em março.
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0));
  target.setUTCDate(Math.min(day, lastDay.getUTCDate()));
  return { startsOn, endsOn: daysBefore(target.toISOString().slice(0, 10), 1) };
}

/** Ano da meta, se ela for de um ano inteiro de janeiro a dezembro. */
export function fullYear({ startsOn, endsOn }: Period): number | null {
  const year = Number(startsOn.slice(0, 4));
  const whole = yearPeriod(year);
  return startsOn === whole.startsOn && endsOn === whole.endsOn ? year : null;
}

/** Quantos meses o período tem, ou `null` se não for um número certo de meses. */
export function periodMonths({ startsOn, endsOn }: Period): number | null {
  const [fromYear, fromMonth] = startsOn.split('-').map(Number);
  const [toYear, toMonth] = endsOn.split('-').map(Number);
  const guess = (toYear - fromYear) * 12 + toMonth - fromMonth;
  return (
    [guess, guess + 1].find(
      (n) => n >= 1 && n <= MAX_MONTHS && monthsPeriod(startsOn, n).endsOn === endsOn,
    ) ?? null
  );
}

export function periodKind(period: Period): PeriodKind {
  if (fullYear(period) !== null) return 'year';
  return periodMonths(period) !== null ? 'months' : 'date';
}

/** O título dado pela pessoa ou, sem ele, o automático. */
export function goalTitle(goal: Period & { title: string | null }): string {
  return goal.title ?? automaticTitle(goal);
}

/** "Meta de 2026" ou "Meta até 09/04/2027". */
export function automaticTitle(period: Period): string {
  const year = fullYear(period);
  return year !== null ? `Meta de ${year}` : `Meta até ${formatDateBr(period.endsOn)}`;
}

/** "De 10/01/2027 a 09/04/2027". */
export function formatPeriod({ startsOn, endsOn }: Period): string {
  return `De ${formatDateBr(startsOn)} a ${formatDateBr(endsOn)}`;
}
