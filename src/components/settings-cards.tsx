/**
 * Cartões da aba Ajustes.
 */
import { useEffect, useState } from 'react';
import { Alert, AppState, Linking } from 'react-native';

import { Button, Card, Text, TextField } from '@/components/ui';
import { db } from '@/db/client';
import { toLocalDateString } from '@/db/dates';
import { exportBooks, exportNotes, exportSessions, type CsvExport } from '@/db/export';
import { deleteGoal, saveGoal } from '@/db/goals';
import { getGoal } from '@/db/stats';
import { useDbQuery } from '@/db/use-db-query';
import { formatBooks, formatPages, maskTime, onlyDigits, parseTime } from '@/lib/format';
import { canNotify, disableReminder, enableReminder, getReminderTime } from '@/lib/reminder';
import { shareCsv } from '@/lib/share-file';

/** Meta de leitura do ano atual. */
export function GoalCard() {
  const year = new Date().getFullYear();
  const goal = useDbQuery((db) => getGoal(db, year));
  return (
    <Card>
      <Text variant="heading">{`Meta de ${year}`}</Text>
      <Text color="textSecondary">
        {goal
          ? `Sua meta: ${formatBooks(goal.booksTarget)}${
              goal.pagesTarget ? ` e ${formatPages(goal.pagesTarget)}` : ''
            }.`
          : 'Defina quantos livros quer ler e acompanhe em Estatísticas.'}
      </Text>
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
    </Card>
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
      <Button label="Salvar meta" onPress={save} />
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
    <Card>
      <Text variant="heading">Lembrete diário</Text>
      <Text color="textSecondary">
        {active
          ? `Ativo todos os dias às ${active}.`
          : 'Receba uma notificação por dia para não esquecer de ler e registrar.'}
      </Text>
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
        onPress={enable}
        disabled={busy}
      />
      {active ? (
        <Button
          label="Desativar lembrete"
          variant="secondary"
          onPress={disable}
          disabled={busy}
        />
      ) : null}
    </Card>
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
    <Card>
      <Text variant="heading">Exportar em CSV</Text>
      <Text color="textSecondary">
        Gera um arquivo que abre no Excel e no Google Planilhas. Você escolhe onde salvar ou para
        quem enviar.
      </Text>
      <Button
        label="Exportar leituras"
        variant="secondary"
        disabled={busy}
        onPress={() => share('leituras', exportSessions(db))}
      />
      <Button
        label="Exportar livros"
        variant="secondary"
        disabled={busy}
        onPress={() => share('livros', exportBooks(db))}
      />
      <Button
        label="Exportar anotações"
        variant="secondary"
        disabled={busy}
        onPress={() => share('anotacoes', exportNotes(db))}
      />
    </Card>
  );
}
