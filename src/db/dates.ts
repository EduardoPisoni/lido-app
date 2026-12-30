/**
 * Funções de data: conversões, máscaras de digitação e datas aproximadas.
 */
import type { DatePrecision } from './schema';

/** Fuso horário atual do aparelho (ex.: America/Sao_Paulo). */
export function currentTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone ?? 'UTC';
  } catch {
    return 'UTC';
  }
}

/** Diferença do horário local para UTC em minutos (Brasília = -180). */
export function utcOffsetMinutes(date: Date): number {
  return -date.getTimezoneOffset();
}

/** Data local no formato AAAA-MM-DD. */
export function toLocalDateString(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Converte AAAA-MM-DD em DD/MM/AAAA. */
export function formatDateBr(isoDate: string): string {
  const [y, m, d] = isoDate.split('-');
  return `${d}/${m}/${y}`;
}

const WEEKDAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const MONTHS = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

/** Dia dentro de um mês já informado: "Hoje", "Ontem" ou "Seg, 28". */
export function formatDayShort(isoDate: string, today: string): string {
  if (isoDate === today) return 'Hoje';
  const [year, month, day] = isoDate.split('-').map(Number);
  if (toLocalDateString(new Date(year, month - 1, day + 1)) === today) return 'Ontem';
  return `${WEEKDAYS[new Date(year, month - 1, day).getDay()]}, ${day}`;
}

/** "2026-12" vira "Dezembro de 2026". */
export function formatMonth(isoMonth: string): string {
  const [year, month] = isoMonth.split('-');
  return `${MONTHS[Number(month) - 1]} de ${year}`;
}

/** Coloca as barras enquanto a pessoa digita: "3011" vira "30/11". */
export function maskDateBr(input: string): string {
  const digits = input.replace(/\D/g, '').slice(0, 8);
  return [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)].filter(Boolean).join('/');
}

/** Mostra só o que se sabe da data: "14/05/2023", "05/2023" ou "2023". */
export function formatPartialDate(isoDate: string, precision: DatePrecision | null): string {
  const full = formatDateBr(isoDate);
  if (precision === 'year') return full.slice(6);
  return precision === 'month' ? full.slice(3) : full;
}

/** Como `maskDateBr`, para campos só de mês e ano ou só de ano. */
export function maskPartialDate(input: string, precision: DatePrecision | null): string {
  if (precision === null) return maskDateBr(input);
  const digits = input.replace(/\D/g, '');
  if (precision === 'year') return digits.slice(0, 4);
  return [digits.slice(0, 2), digits.slice(2, 6)].filter(Boolean).join('/');
}

/**
 * Lê o que `formatPartialDate` escreve. Sem o dia ou o mês, devolve o primeiro dia
 * do período: "05/2023" vira 2023-05-01. Devolve null se a data não existir.
 */
export function parsePartialDate(input: string, precision: DatePrecision | null): string | null {
  const prefix = precision === 'year' ? '01/01/' : precision === 'month' ? '01/' : '';
  return parseDateBr(prefix + input.trim());
}

/** Último dia (AAAA-MM-DD) em que a data aproximada pode ter sido. */
export function lastPossibleDay(isoDate: string, precision: DatePrecision | null): string {
  if (precision === null) return isoDate;
  const [year, month] = isoDate.split('-').map(Number);
  return toLocalDateString(
    precision === 'year' ? new Date(year, 11, 31) : new Date(year, month, 0),
  );
}

/** Converte DD/MM/AAAA em AAAA-MM-DD. Devolve null se a data não existir. */
export function parseDateBr(input: string): string | null {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(input.trim());
  if (!match) return null;
  const [, d, m, y] = match;
  // Datas impossíveis (ex.: 31/02) "transbordam" para outro dia e não batem na volta.
  const date = new Date(Number(y), Number(m) - 1, Number(d));
  const iso = `${y}-${m}-${d}`;
  return toLocalDateString(date) === iso ? iso : null;
}
