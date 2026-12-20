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

/** Converte AAAA-MM-DD em DD/MM/AAAA. */
export function formatDateBr(isoDate: string): string {
  const [y, m, d] = isoDate.split('-');
  return `${d}/${m}/${y}`;
}

/** Coloca as barras enquanto a pessoa digita: "3011" vira "30/11". */
export function maskDateBr(input: string): string {
  const digits = input.replace(/\D/g, '').slice(0, 8);
  return [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)].filter(Boolean).join('/');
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
