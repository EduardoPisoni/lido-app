import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

/** Grava o CSV na pasta temporária do app e abre a tela de compartilhar do celular. */
export async function shareCsv(fileName: string, content: string) {
  const file = new File(Paths.cache, fileName);
  file.create({ overwrite: true });
  await file.write(content);
  await Sharing.shareAsync(file.uri, {
    mimeType: 'text/csv',
    UTI: 'public.comma-separated-values-text',
    dialogTitle: 'Exportar dados do Lido',
  });
}
