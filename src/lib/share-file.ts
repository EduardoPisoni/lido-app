import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

type FileType = { mimeType: string; UTI: string };

const CSV: FileType = { mimeType: 'text/csv', UTI: 'public.comma-separated-values-text' };
const JSON_FILE: FileType = { mimeType: 'application/json', UTI: 'public.json' };

/** Grava o arquivo na pasta temporária do app e abre a tela de compartilhar do celular. */
async function shareFile(fileName: string, content: string, type: FileType, dialogTitle: string) {
  const file = new File(Paths.cache, fileName);
  file.create({ overwrite: true });
  await file.write(content);
  await Sharing.shareAsync(file.uri, { ...type, dialogTitle });
}

export function shareCsv(fileName: string, content: string) {
  return shareFile(fileName, content, CSV, 'Exportar dados do Lido');
}

export function shareBackupFile(fileName: string, content: string) {
  return shareFile(fileName, content, JSON_FILE, 'Salvar backup do Lido');
}

/** Um backup do Lido tem poucos MB; acima disto, certamente não é um. */
const MAX_BACKUP_BYTES = 50 * 1024 * 1024;

/**
 * Abre o seletor de arquivos do celular e devolve o texto do arquivo escolhido,
 * ou null se a pessoa cancelar. Não filtra por tipo: o Drive e outros apps nem
 * sempre marcam o .json como JSON, e o conteúdo é conferido depois.
 */
export async function pickTextFile(): Promise<{ text: string } | { tooLarge: true } | null> {
  const picked = await File.pickFileAsync();
  if (picked.canceled) return null;
  const file = picked.result;
  if ((file.size ?? 0) > MAX_BACKUP_BYTES) return { tooLarge: true };
  return { text: await file.text() };
}

/** Abre a tela de compartilhar com uma imagem PNG já salva (ex.: o resumo do ano). */
export async function shareImage(uri: string) {
  await Sharing.shareAsync(uri, {
    mimeType: 'image/png',
    UTI: 'public.png',
    dialogTitle: 'Compartilhar resumo do ano',
  });
}
