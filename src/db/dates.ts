/**
 * Funções de data usadas no registro de sessões.
 */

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
