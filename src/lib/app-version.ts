import Constants from 'expo-constants';
import * as Updates from 'expo-updates';

import { formatDateBr, toLocalDateString } from '@/db/dates';

/**
 * "Versão 1.0.0" e, na linha de baixo, o dia em que foi publicada a atualização pela
 * internet em uso ("30/12/26"). O número não muda nessas atualizações.
 */
export function appVersionLabel(): string {
  const version = `Versão ${Constants.expoConfig?.version ?? 'desconhecida'}`;
  const { createdAt, isEmbeddedLaunch } = Updates;
  // Sem data em desenvolvimento; com o código que veio da loja, só o número basta.
  if (!createdAt || isEmbeddedLaunch) return version;
  const day = formatDateBr(toLocalDateString(createdAt));
  return `${version}\n${day.slice(0, 6)}${day.slice(8)}`;
}
