const ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
};

/**
 * Deixa a sinopse em texto puro. O Google Books manda HTML e a Open Library
 * manda Markdown, às vezes com links de fonte e listas de outras edições no fim.
 * Devolve `null` se não sobrar texto.
 */
export function cleanSynopsis(raw: string | undefined): string | null {
  if (!raw) return null;
  const text = raw
    .replace(/\r\n?/g, '\n')
    // HTML
    .replace(/<br\s*\/?>|<\/(p|div|li)>/gi, '\n')
    .replace(/<\/?[a-z][^>]*>/gi, '')
    .replace(/&#(\d+);/g, (match, code) => fromCode(Number(code), match))
    .replace(/&#x([\da-f]+);/gi, (match, code) => fromCode(parseInt(code, 16), match))
    .replace(/&([a-z]+);/gi, (match, name) => ENTITIES[name.toLowerCase()] ?? match)
    // Markdown: o que vem depois de uma linha de traços são notas da Open Library.
    .replace(/\n\s*-{3,}[\s\S]*$/, '')
    .replace(/^\s*\[[^\]]+\]:\s*\S+.*$/gm, '')
    .replace(/\(\s*\[source\](\[[^\]]*\]|\([^)]*\))?\s*\)/gi, '')
    .replace(/\[([^\]]+)\](\[[^\]]*\]|\([^)]*\))/g, '$1')
    .replace(/(\*\*|__)(.+?)\1/g, '$2')
    .replace(/\*(\S(?:[^*\n]*\S)?)\*/g, '$1')
    // Espaços
    .replace(/[^\S\n]+/g, ' ')
    .replace(/ ?\n ?/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return text || null;
}

function fromCode(code: number, fallback: string): string {
  return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : fallback;
}
