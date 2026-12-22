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

/**
 * Lê um CSV (RFC 4180): campos entre aspas podem ter separador, aspas dobradas
 * e quebras de linha. Detecta vírgula ou ponto e vírgula pela primeira linha e
 * ignora a marca BOM. Linhas totalmente vazias são descartadas.
 */
export function parseCsv(text: string): string[][] {
  const source = text.startsWith('\uFEFF') ? text.slice(1) : text;
  const firstLine = source.slice(0, source.search(/\r?\n|$/));
  const separator = count(firstLine, ';') > count(firstLine, ',') ? ';' : ',';

  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < source.length; i++) {
    const char = source[i];
    if (quoted) {
      if (char !== '"') cell += char;
      else if (source[i + 1] === '"') {
        cell += '"';
        i++;
      } else quoted = false;
    } else if (char === '"') quoted = true;
    else if (char === separator) {
      row.push(cell);
      cell = '';
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && source[i + 1] === '\n') i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else cell += char;
  }
  row.push(cell);
  rows.push(row);
  return rows.filter((r) => r.some((c) => c.trim() !== ''));
}

function count(text: string, char: string) {
  return text.split(char).length - 1;
}
