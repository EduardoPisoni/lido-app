/**
 * Cartões da aba Ajustes.
 */
import { useEffect, useState } from 'react';
import { Alert, AppState, Linking } from 'react-native';

import { Accordion, Button, Text, TextField } from '@/components/ui';
import { db } from '@/db/client';
import {
  BackupError,
  countRows,
  createBackup,
  parseBackup,
  restoreBackup,
  type Backup,
} from '@/db/backup';
import { formatDateBr, toLocalDateString } from '@/db/dates';
import { exportBooks, exportNotes, exportSessions, type CsvExport } from '@/db/export';
import { deleteGoal, saveGoal } from '@/db/goals';
import { importBooks, planImport, type ImportPlan } from '@/db/import';
import { STATUS_OPTIONS } from '@/db/labels';
import type { ReadingStatus } from '@/db/schema';
import { getGoal } from '@/db/stats';
import { useDbQuery } from '@/db/use-db-query';
import {
  formatBooks,
  formatNumber,
  formatPages,
  maskTime,
  onlyDigits,
  parseTime,
} from '@/lib/format';
import { ImportError, parseGoodreadsCsv } from '@/lib/goodreads';
import { canNotify, disableReminder, enableReminder, getReminderTime } from '@/lib/reminder';
import { pickTextFile, shareBackupFile, shareCsv } from '@/lib/share-file';

/** Meta de leitura do ano atual. */
export function GoalCard() {
  const year = new Date().getFullYear();
  const goal = useDbQuery((db) => getGoal(db, year));
  return (
    <Accordion
      title={`Meta de ${year}`}
      summary={
        goal
          ? `Sua meta: ${formatBooks(goal.booksTarget)}${
              goal.pagesTarget ? ` e ${formatPages(goal.pagesTarget)}` : ''
            }.`
          : 'Defina quantos livros quer ler e acompanhe em Estatísticas.'
      }>
      <GoalForm
        // Recomeça os campos se a meta mudar por fora, por exemplo ao apagar os dados.
        key={`${goal?.booksTarget}-${goal?.pagesTarget}`}
        year={year}
        books={goal?.booksTarget ?? null}
        pages={goal?.pagesTarget ?? null}
      />
      {goal ? (
        <Button
          label="Remover meta"
          variant="danger"
          icon="trash-outline"
          onPress={() => confirmRemoveGoal(year)}
        />
      ) : null}
    </Accordion>
  );
}

function confirmRemoveGoal(year: number) {
  Alert.alert(`Remover a meta de ${year}?`, 'O progresso deixa de aparecer em Hoje e em Estatísticas.', [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Remover', style: 'destructive', onPress: () => deleteGoal(db, year) },
  ]);
}

function GoalForm({
  year,
  books,
  pages,
}: {
  year: number;
  books: number | null;
  pages: number | null;
}) {
  const [booksText, setBooksText] = useState(books ? String(books) : '');
  const [pagesText, setPagesText] = useState(pages ? String(pages) : '');
  const [errors, setErrors] = useState<{ books?: string; pages?: string }>({});

  const save = () => {
    const booksTarget = Number(booksText);
    const pagesTarget = pagesText ? Number(pagesText) : null;
    const found = {
      books: booksTarget > 0 ? undefined : 'Informe quantos livros quer ler.',
      pages: pagesTarget === 0 ? 'As páginas precisam ser mais que zero.' : undefined,
    };
    setErrors(found);
    if (found.books || found.pages) return;
    saveGoal(db, { year, booksTarget, pagesTarget });
  };

  return (
    <>
      <TextField
        label="Livros no ano"
        value={booksText}
        onChangeText={(t) => setBooksText(onlyDigits(t))}
        error={errors.books}
        keyboardType="number-pad"
        maxLength={4}
      />
      <TextField
        label="Páginas no ano (opcional)"
        value={pagesText}
        onChangeText={(t) => setPagesText(onlyDigits(t))}
        error={errors.pages}
        keyboardType="number-pad"
        maxLength={6}
      />
      <Button label="Salvar meta" icon="checkmark" onPress={save} />
    </>
  );
}

/** Notificação diária para lembrar de ler. */
export function ReminderCard() {
  const [active, setActive] = useState(getReminderTime);
  const [time, setTime] = useState(active ?? '20:00');
  const [error, setError] = useState<string>();
  const [blocked, setBlocked] = useState(false);
  const [busy, setBusy] = useState(false);

  // A permissão pode mudar nos ajustes do celular, fora do app.
  useEffect(() => {
    if (!active && !blocked) return;
    const check = () => {
      canNotify().then((allowed) => setBlocked(!allowed), () => {});
    };
    check();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') check();
    });
    return () => subscription.remove();
  }, [active, blocked]);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    try {
      await action();
    } catch {
      Alert.alert('Não foi possível mudar o lembrete', 'Tente de novo em instantes.');
    } finally {
      setBusy(false);
    }
  };

  const enable = () => {
    const parsed = parseTime(time);
    setError(parsed ? undefined : 'Horário inválido. Use o formato HH:MM, como 20:30.');
    if (!parsed) return;
    run(async () => {
      const allowed = await enableReminder(parsed);
      setBlocked(!allowed);
      if (allowed) setActive(parsed);
    });
  };

  const disable = () =>
    run(async () => {
      await disableReminder();
      setActive(null);
      setBlocked(false);
    });

  return (
    <Accordion
      title="Lembrete diário"
      summary={
        active
          ? `Ativo todos os dias às ${active}.${
              blocked ? ' Mas as notificações estão bloqueadas.' : ''
            }`
          : 'Receba uma notificação por dia para não esquecer de ler e registrar.'
      }>
      {blocked ? (
        <>
          <Text color="accentText" accessibilityLiveRegion="polite">
            As notificações do Lido estão bloqueadas. Libere nos ajustes do celular para receber o
            lembrete.
          </Text>
          <Button
            label="Abrir ajustes do celular"
            variant="secondary"
            onPress={() => Linking.openSettings()}
          />
        </>
      ) : null}
      <TextField
        label="Horário"
        value={time}
        onChangeText={(t) => setTime(maskTime(t))}
        error={error}
        hint="O celular pode atrasar alguns minutos para economizar bateria."
        placeholder="HH:MM"
        keyboardType="number-pad"
        maxLength={5}
      />
      <Button
        label={active ? 'Mudar horário' : 'Ativar lembrete'}
        icon="notifications-outline"
        onPress={enable}
        disabled={busy}
      />
      {active ? (
        <Button
          label="Desativar lembrete"
          variant="secondary"
          icon="notifications-off-outline"
          onPress={disable}
          disabled={busy}
        />
      ) : null}
    </Accordion>
  );
}

/** Backup completo em um arquivo, para restaurar neste ou em outro celular. */
export function BackupCard() {
  const [busy, setBusy] = useState(false);

  const save = async () => {
    setBusy(true);
    try {
      const backup = createBackup(db);
      await shareBackupFile(
        `lido-backup-${toLocalDateString(new Date())}.json`,
        JSON.stringify(backup),
      );
    } catch {
      Alert.alert('Não foi possível fazer o backup', 'Tente de novo em instantes.');
    } finally {
      setBusy(false);
    }
  };

  const restore = async () => {
    setBusy(true);
    try {
      const picked = await pickTextFile();
      if (!picked) return;
      if ('tooLarge' in picked) throw new BackupError('Este arquivo não é um backup do Lido.');
      const backup = parseBackup(picked.text);
      confirmRestore(backup);
    } catch (error) {
      showBackupError(error);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Accordion
      title="Backup"
      summary="Salve um arquivo com todos os seus dados para não perdê-los ao trocar de celular.">
      <Text color="textSecondary">
        Guarde o arquivo fora do celular, por exemplo no Google Drive ou no seu e-mail. Para
        recuperar, toque em Restaurar e escolha o arquivo.
      </Text>
      <Button label="Fazer backup" icon="cloud-upload-outline" disabled={busy} onPress={save} />
      <Button
        label="Restaurar backup"
        variant="secondary"
        icon="cloud-download-outline"
        disabled={busy}
        onPress={restore}
      />
    </Accordion>
  );
}

function confirmRestore(backup: Backup) {
  const counts = countRows(backup);
  const parts = [
    formatBooks(counts.books),
    `${formatNumber(counts.sessions)} ${counts.sessions === 1 ? 'sessão' : 'sessões'}`,
    `${formatNumber(counts.notes)} ${counts.notes === 1 ? 'anotação' : 'anotações'}`,
  ];
  const day = formatDateBr(toLocalDateString(new Date(backup.exportedAt)));
  Alert.alert(
    'Restaurar este backup?',
    `Backup de ${day}, com ${parts.slice(0, -1).join(', ')} e ${parts.at(-1)}.\n\n` +
      'Todos os dados atuais deste celular serão apagados e trocados pelos do arquivo.',
    [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Restaurar',
        style: 'destructive',
        onPress: () => {
          try {
            restoreBackup(db, backup);
            Alert.alert('Backup restaurado', 'Seus dados já estão de volta.');
          } catch (error) {
            showBackupError(error);
          }
        },
      },
    ],
  );
}

function showBackupError(error: unknown) {
  Alert.alert(
    'Não foi possível restaurar',
    error instanceof BackupError ? error.message : 'Tente de novo em instantes.',
  );
}

/** Importação da estante exportada pelo Goodreads. */
export function ImportCard() {
  const [busy, setBusy] = useState(false);

  const pick = async () => {
    setBusy(true);
    try {
      const picked = await pickTextFile();
      if (!picked) return;
      if ('tooLarge' in picked) {
        throw new ImportError('Este arquivo não é uma exportação do Goodreads.');
      }
      const parsed = parseGoodreadsCsv(picked.text);
      confirmImport(planImport(db, parsed.books), parsed.invalidRows);
    } catch (error) {
      Alert.alert(
        'Não foi possível importar',
        error instanceof ImportError ? error.message : 'Tente de novo em instantes.',
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <Accordion
      title="Importar do Goodreads"
      summary="Traga os livros que você já registrou lá, com status, nota e data em que terminou.">
      <Text color="textSecondary">
        No site do Goodreads, abra My Books, depois Import and export, e toque em Export Library.
        Baixe o arquivo CSV e escolha ele aqui. Livros que já estão na sua estante são ignorados.
      </Text>
      <Text color="textSecondary">
        O Goodreads não guarda as sessões de leitura, então o histórico entra sem páginas por
        dia.
      </Text>
      <Button
        label="Escolher arquivo do Goodreads"
        variant="secondary"
        icon="document-text-outline"
        disabled={busy}
        onPress={pick}
      />
    </Accordion>
  );
}

const STATUS_PLURALS: Record<ReadingStatus, [string, string]> = {
  read: ['lido', 'lidos'],
  reading: ['lendo', 'lendo'],
  want_to_read: ['quero ler', 'quero ler'],
  abandoned: ['abandonado', 'abandonados'],
};

function confirmImport({ toAdd, duplicates }: ImportPlan, invalidRows: number) {
  const skipped = [
    duplicates > 0
      ? `${formatBooks(duplicates)} já ${duplicates === 1 ? 'está' : 'estão'} na estante e ${
          duplicates === 1 ? 'será ignorado' : 'serão ignorados'
        }.`
      : null,
    invalidRows > 0
      ? `${formatNumber(invalidRows)} ${invalidRows === 1 ? 'linha sem título será ignorada' : 'linhas sem título serão ignoradas'}.`
      : null,
  ].filter(Boolean);

  if (toAdd.length === 0) {
    Alert.alert('Nada para importar', skipped.join('\n') || 'O arquivo não tem livros.');
    return;
  }

  const byStatus = STATUS_OPTIONS.map(({ value }) => {
    const n = toAdd.filter((b) => b.status === value).length;
    return n > 0 ? `${formatNumber(n)} ${STATUS_PLURALS[value][n === 1 ? 0 : 1]}` : null;
  }).filter((part): part is string => part !== null);
  const list =
    byStatus.length > 1
      ? `${byStatus.slice(0, -1).join(', ')} e ${byStatus.at(-1)}`
      : byStatus[0];

  Alert.alert(
    `Importar ${formatBooks(toAdd.length)}?`,
    [`${list}.`, ...skipped].join('\n\n'),
    [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Importar',
        onPress: () => {
          try {
            importBooks(db, toAdd);
            Alert.alert(
              'Importação concluída',
              `${formatBooks(toAdd.length)} ${toAdd.length === 1 ? 'entrou' : 'entraram'} na sua estante.`,
            );
          } catch {
            Alert.alert('Não foi possível importar', 'Nada foi gravado. Tente de novo em instantes.');
          }
        },
      },
    ],
  );
}

/** Exportação dos dados em CSV. */
export function ExportCard() {
  const [busy, setBusy] = useState(false);

  const share = async (name: string, { content, rowCount }: CsvExport) => {
    if (rowCount === 0) {
      Alert.alert('Nada para exportar', 'Adicione livros e registre leituras primeiro.');
      return;
    }
    setBusy(true);
    try {
      await shareCsv(`lido-${name}-${toLocalDateString(new Date())}.csv`, content);
    } catch {
      Alert.alert('Não foi possível exportar', 'Tente de novo em instantes.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Accordion
      title="Exportar em CSV"
      summary="Gera um arquivo que abre no Excel e no Google Planilhas. Você escolhe onde salvar ou para quem enviar.">
      <Button
        label="Exportar leituras"
        variant="secondary"
        icon="share-outline"
        disabled={busy}
        onPress={() => share('leituras', exportSessions(db))}
      />
      <Button
        label="Exportar livros"
        variant="secondary"
        icon="share-outline"
        disabled={busy}
        onPress={() => share('livros', exportBooks(db))}
      />
      <Button
        label="Exportar anotações"
        variant="secondary"
        icon="share-outline"
        disabled={busy}
        onPress={() => share('anotacoes', exportNotes(db))}
      />
    </Accordion>
  );
}
