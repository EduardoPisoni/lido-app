/**
 * Cartões da tela Ajustes.
 */
import { useEffect, useState } from 'react';
import { Alert, AppState, Linking, StyleSheet, View } from 'react-native';

import { Accordion, Button, Card, ChipGroup, IconButton, Text, TextField } from '@/components/ui';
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
import { importBooks, planImport, type ImportPlan } from '@/db/import';
import { STATUS_OPTIONS } from '@/db/labels';
import { deleteLocation, getCustomLocations, type CustomLocation } from '@/db/locations';
import type { ReadingStatus } from '@/db/schema';
import { useDbQuery } from '@/db/use-db-query';
import {
  formatBooks,
  formatNumber,
  maskTime,
  parseTime,
} from '@/lib/format';
import { ImportError, parseGoodreadsCsv } from '@/lib/goodreads';
import { canNotify, disableReminder, enableReminder, getReminderTime } from '@/lib/reminder';
import { pickTextFile, shareBackupFile, shareCsv } from '@/lib/share-file';
import { THEME_OPTIONS, useThemeChoice } from '@/lib/theme-choice';
import { Spacing } from '@/theme';

/** Tema claro, escuro ou o mesmo do celular. */
export function ThemeCard() {
  const [choice, setChoice] = useThemeChoice();
  return (
    <Card>
      <ChipGroup options={THEME_OPTIONS} value={choice} onChange={setChoice} />
      <Text variant="caption" color="textSecondary">
        Em Sistema, o app acompanha o modo claro ou escuro do celular.
      </Text>
    </Card>
  );
}

/** Notificação diária para lembrar de ler. */
export function ReminderCard() {
  const [active, setActive] = useState(getReminderTime);
  const [time, setTime] = useState(active ?? '20:00');
  const [error, setError] = useState<string>();
  const [blocked, setBlocked] = useState(false);
  const [busy, setBusy] = useState<'enable' | 'disable' | null>(null);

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

  const run = async (name: 'enable' | 'disable', action: () => Promise<void>) => {
    setBusy(name);
    try {
      await action();
    } catch {
      Alert.alert('Não foi possível mudar o lembrete', 'Tente de novo em instantes.');
    } finally {
      setBusy(null);
    }
  };

  const enable = () => {
    const parsed = parseTime(time);
    setError(parsed ? undefined : 'Horário inválido. Use o formato HH:MM, como 20:30.');
    if (!parsed) return;
    run('enable', async () => {
      const allowed = await enableReminder(parsed);
      setBlocked(!allowed);
      if (allowed) setActive(parsed);
    });
  };

  const disable = () =>
    run('disable', async () => {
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
        loading={busy === 'enable'}
        disabled={busy !== null}
      />
      {active ? (
        <Button
          label="Desativar lembrete"
          variant="secondary"
          icon="notifications-off-outline"
          onPress={disable}
          loading={busy === 'disable'}
          disabled={busy !== null}
        />
      ) : null}
    </Accordion>
  );
}

/** Locais de leitura criados pela pessoa, para excluir. Só aparece se houver algum. */
export function LocationsCard() {
  const locations = useDbQuery((db) => getCustomLocations(db));
  if (locations.length === 0) return null;

  const confirmDelete = ({ id, name, sessionCount }: CustomLocation) =>
    Alert.alert(
      `Excluir o local "${name}"?`,
      sessionCount === 0
        ? 'Nenhuma leitura foi registrada nele.'
        : sessionCount === 1
          ? 'A leitura registrada nele continua, mas sem o local.'
          : `As ${formatNumber(sessionCount)} leituras registradas nele continuam, mas sem o local.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Excluir', style: 'destructive', onPress: () => deleteLocation(db, id) },
      ],
    );

  return (
    <Accordion
      title="Locais de leitura"
      summary="Os que você criou ao registrar uma leitura.">
      {locations.map((location) => (
        <View key={location.id} style={styles.location}>
          <Text style={styles.locationName}>{location.name}</Text>
          <IconButton
            small
            icon="trash-outline"
            label={`Excluir ${location.name}`}
            onPress={() => confirmDelete(location)}
          />
        </View>
      ))}
    </Accordion>
  );
}

/** Backup completo em um arquivo, para restaurar neste ou em outro celular. */
export function BackupCard() {
  const [busy, setBusy] = useState<'save' | 'restore' | null>(null);

  const save = async () => {
    setBusy('save');
    try {
      const backup = createBackup(db);
      await shareBackupFile(
        `lido-backup-${toLocalDateString(new Date())}.json`,
        JSON.stringify(backup),
      );
    } catch {
      Alert.alert('Não foi possível fazer o backup', 'Tente de novo em instantes.');
    } finally {
      setBusy(null);
    }
  };

  const restore = async () => {
    setBusy('restore');
    try {
      const picked = await pickTextFile();
      if (!picked) return;
      if ('tooLarge' in picked) throw new BackupError('Este arquivo não é um backup do Lido.');
      const backup = parseBackup(picked.text);
      confirmRestore(backup);
    } catch (error) {
      showBackupError(error);
    } finally {
      setBusy(null);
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
      <Button
        label="Fazer backup"
        icon="cloud-upload-outline"
        loading={busy === 'save'}
        disabled={busy !== null}
        onPress={save}
      />
      <Button
        label="Restaurar backup"
        variant="secondary"
        icon="cloud-download-outline"
        loading={busy === 'restore'}
        disabled={busy !== null}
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
        loading={busy}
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
  /** Nome do arquivo que está sendo exportado */
  const [busy, setBusy] = useState<string | null>(null);

  const share = async (name: string, { content, rowCount }: CsvExport) => {
    if (rowCount === 0) {
      Alert.alert('Nada para exportar', 'Adicione livros e registre leituras primeiro.');
      return;
    }
    setBusy(name);
    try {
      await shareCsv(`lido-${name}-${toLocalDateString(new Date())}.csv`, content);
    } catch {
      Alert.alert('Não foi possível exportar', 'Tente de novo em instantes.');
    } finally {
      setBusy(null);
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
        loading={busy === 'leituras'}
        disabled={busy !== null}
        onPress={() => share('leituras', exportSessions(db))}
      />
      <Button
        label="Exportar livros"
        variant="secondary"
        icon="share-outline"
        loading={busy === 'livros'}
        disabled={busy !== null}
        onPress={() => share('livros', exportBooks(db))}
      />
      <Button
        label="Exportar anotações"
        variant="secondary"
        icon="share-outline"
        loading={busy === 'anotacoes'}
        disabled={busy !== null}
        onPress={() => share('anotacoes', exportNotes(db))}
      />
    </Accordion>
  );
}

const styles = StyleSheet.create({
  location: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, minHeight: 44 },
  locationName: { flex: 1 },
});
