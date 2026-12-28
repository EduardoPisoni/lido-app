/**
 * Textos das confirmações de ações sobre uma leitura, usados na página do livro
 * e no menu de ações rápidas da Estante.
 */
import { datesForStatus, type ReadingDates } from '@/db/books';
import { formatDateBr, formatPartialDate } from '@/db/dates';
import { STATUS_OPTIONS } from '@/db/labels';
import type { ReadingStatus } from '@/db/schema';

export type Confirmation = { title: string; message: string };

/** Aviso para quando a troca de status apaga uma data já salva; `null` se nada se perde. */
export function statusChangeWarning(
  reading: ReadingDates,
  next: ReadingStatus,
): Confirmation | null {
  const dates = datesForStatus(reading, next);
  const lost: string[] = [];
  if (reading.startedOn && !dates.startedOn) {
    lost.push(`início (${formatDateBr(reading.startedOn)})`);
  }
  if (reading.finishedOn && !dates.finishedOn) {
    lost.push(`término (${formatPartialDate(reading.finishedOn, reading.finishedPrecision)})`);
  }
  if (lost.length === 0) return null;

  const label = STATUS_OPTIONS.find((s) => s.value === next)?.label;
  return {
    title: `Mudar para "${label}"?`,
    message: `Será apagada a data de ${lost.join(' e de ')}.`,
  };
}

/** Confirmação de exclusão: só a leitura, se houver outras, ou o livro todo. */
export function deleteConfirmation(reading: {
  title: string;
  readingCount: number;
}): Confirmation {
  return reading.readingCount > 1
    ? {
        title: 'Excluir esta leitura?',
        message:
          'As sessões desta leitura serão apagadas, o que muda suas estatísticas. O livro e as outras leituras dele continuam.',
      }
    : {
        title: `Excluir "${reading.title}"?`,
        message:
          'O livro e todas as sessões de leitura dele serão apagados. Isso também muda suas estatísticas.',
      };
}
