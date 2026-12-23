/**
 * Idiomas das edições. O Google Books usa códigos de duas letras ("pt-BR") e a
 * Open Library, de três ("por"); aqui os dois viram o de duas.
 */
const LANGUAGES = [
  { code: 'pt', long: 'por', label: 'Português' },
  { code: 'en', long: 'eng', label: 'Inglês' },
  { code: 'es', long: 'spa', label: 'Espanhol' },
  { code: 'fr', long: 'fre', label: 'Francês' },
  { code: 'it', long: 'ita', label: 'Italiano' },
  { code: 'de', long: 'ger', label: 'Alemão' },
  { code: 'nl', long: 'dut', label: 'Holandês' },
  { code: 'ru', long: 'rus', label: 'Russo' },
  { code: 'pl', long: 'pol', label: 'Polonês' },
  { code: 'sv', long: 'swe', label: 'Sueco' },
  { code: 'ja', long: 'jpn', label: 'Japonês' },
  { code: 'zh', long: 'chi', label: 'Chinês' },
  { code: 'ko', long: 'kor', label: 'Coreano' },
  { code: 'ar', long: 'ara', label: 'Árabe' },
  { code: 'la', long: 'lat', label: 'Latim' },
];

/** Código de duas letras do idioma. Um idioma fora da lista fica como veio. */
export function languageCode(raw: string | undefined): string | null {
  const code = raw?.toLowerCase().split('-')[0];
  if (!code) return null;
  return LANGUAGES.find((l) => l.long === code)?.code ?? code;
}

/** Nome do idioma, ou `null` se não estiver na lista. */
export function languageLabel(code: string | null): string | null {
  return LANGUAGES.find((l) => l.code === code)?.label ?? null;
}
