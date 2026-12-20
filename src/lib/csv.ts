export type CsvValue = string | number | null;

/**
 * Monta um CSV que o Excel em português abre direto: separado por ponto e
 * vírgula e com a marca (BOM) que faz os acentos aparecerem certos. O Google
 * Planilhas também reconhece esse formato.
 */
export function toCsv(header: string[], rows: CsvValue[][]): string {
  return '\uFEFF' + [header, ...rows].map((row) => row.map(csvCell).join(';') + '\r\n').join('');
}

function csvCell(value: CsvValue): string {
  if (value === null) return '';
  if (typeof value === 'number') return String(value);
  // Um título que começa com "=" ou parecido seria executado como fórmula pela
  // planilha. O apóstrofo faz com que seja lido como texto.
  const text = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[";\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}
