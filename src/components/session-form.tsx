import { useState } from 'react';
import { StyleSheet, Switch, View } from 'react-native';

import { DateField, FieldGroup, dateError } from '@/components/form';
import { LocationField, NO_PLACE } from '@/components/location-field';
import { Button, Card, ChipGroup, IconButton, Text, TextField } from '@/components/ui';
import { db } from '@/db/client';
import { parseDateBr, toLocalDateString } from '@/db/dates';
import { findOrCreateLocation } from '@/db/locations';
import { findNeighbors } from '@/db/session-plan';
import { getReadingSessions, type ActiveReading, type SessionInput } from '@/db/sessions';
import { useDbQuery } from '@/db/use-db-query';
import { onlyDigits } from '@/lib/format';
import {
  formatTimer,
  pauseTimer,
  resetTimer,
  startTimer,
  timerMinutes,
  useReadingTimer,
} from '@/lib/reading-timer';
import { Spacing, Typography, useColors } from '@/theme';

type DayChoice = 'today' | 'yesterday' | 'other';

const DAY_OPTIONS: { value: DayChoice; label: string }[] = [
  { value: 'today', label: 'Hoje' },
  { value: 'yesterday', label: 'Ontem' },
  { value: 'other', label: 'Outro dia' },
];

const MINUTES_IN_DAY = 24 * 60;

function resolveDay(choice: DayChoice, date: string): string | null {
  if (choice === 'other') return parseDateBr(date);
  const day = new Date();
  if (choice === 'yesterday') day.setDate(day.getDate() - 1);
  return toLocalDateString(day);
}

type Errors = { firstPage?: string; endPage?: string; minutes?: string; date?: string };

/** Campos de uma sessão de leitura do livro escolhido. */
export function SessionForm({
  reading,
  onSubmit,
}: {
  reading: ActiveReading;
  onSubmit: (input: SessionInput) => void;
}) {
  const colors = useColors();
  const { readingId, totalPages, initialPage } = reading;
  const isAudio = reading.format === 'audiobook';
  const existing = useDbQuery((db) => getReadingSessions(db, readingId));
  const timer = useReadingTimer();

  const [dayChoice, setDayChoice] = useState<DayChoice>('today');
  const [date, setDate] = useState('');
  const [firstPage, setFirstPage] = useState('');
  const [endPage, setEndPage] = useState('');
  // Se o cronômetro já contou algo (por exemplo, antes de fechar o app), começa com esse tempo.
  const [minutes, setMinutes] = useState(() =>
    timer.started ? String(timerMinutes(timer.elapsedMs)) : '',
  );
  const [place, setPlace] = useState(NO_PLACE);
  const [newPlace, setNewPlace] = useState('');
  const [finished, setFinished] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [submitted, setSubmitted] = useState(false);

  // Enquanto a data digitada não é válida, usa hoje para mostrar a página de partida.
  const day = resolveDay(dayChoice, date);
  const { previous, next } = findNeighbors(existing, day ?? toLocalDateString(new Date()));

  // Onde a pessoa estava antes desta sessão; null se o app ainda não sabe.
  const knownPage = previous?.endPage ?? initialPage;

  const changeEndPage = (text: string) => {
    const digits = onlyDigits(text);
    setEndPage(digits);
    // Chegar à última página marca "terminei" sozinho; a pessoa ainda pode desmarcar.
    if (totalPages !== null) setFinished(Number(digits) === totalPages);
  };

  // Com o cronômetro rodando, os minutos acompanham o tempo dele.
  const shownMinutes = timer.running ? String(timerMinutes(timer.elapsedMs)) : minutes;

  // Digitar os minutos pausa o cronômetro: o valor digitado é o que vale.
  const changeMinutes = (text: string) => {
    if (timer.running) pauseTimer();
    setMinutes(onlyDigits(text));
  };

  const toggleTimer = () => {
    if (timer.running) {
      setMinutes(String(timerMinutes(timer.elapsedMs)));
      pauseTimer();
    } else {
      startTimer();
    }
  };

  const clearTimer = () => {
    resetTimer();
    setMinutes('');
  };

  const changeFinished = (value: boolean) => {
    setFinished(value);
    if (value && !endPage && totalPages !== null) setEndPage(String(totalPages));
  };

  const submit = () => {
    const from = knownPage ?? Number(firstPage);
    const to = isAudio ? null : Number(endPage);
    const durationMin = shownMinutes ? Number(shownMinutes) : null;

    const found: Errors = {};
    if (dayChoice === 'other') {
      found.date = date ? dateError(date) : 'Informe a data.';
    }
    if (to !== null) {
      if (!endPage) {
        found.endPage = 'Informe a página onde parou.';
      } else if (totalPages !== null && to > totalPages) {
        found.endPage = `O livro tem ${totalPages} páginas.`;
      } else if (to <= from) {
        found.endPage = `Precisa ser depois da página ${from}, onde você começou.`;
      } else if (next?.endPage && to >= next.endPage) {
        found.endPage = `Precisa ser antes da página ${next.endPage}, registrada em um dia seguinte.`;
      }
    }
    if (isAudio && !durationMin) {
      found.minutes = 'Informe quantos minutos você ouviu.';
    } else if (durationMin === 0) {
      found.minutes = 'Os minutos precisam ser mais que zero.';
    } else if (durationMin !== null && durationMin > MINUTES_IN_DAY) {
      found.minutes = 'Um dia tem no máximo 1440 minutos.';
    }
    setErrors(found);
    if (!day || Object.values(found).some(Boolean)) return;

    // Um local escrito que ficou sem tocar em adicionar também vale.
    const finalPlace = findOrCreateLocation(db, newPlace) ?? place;
    // Evita registrar duas vezes com um toque repetido enquanto o modal fecha.
    setSubmitted(true);
    // O tempo do cronômetro foi usado nesta sessão.
    resetTimer();
    onSubmit({ readingId, day, firstPage: from, endPage: to, durationMin, place: finalPlace, finished });
  };

  return (
    <>
      {isAudio ? null : (
        <>
          {knownPage !== null ? null : (
            <TextField
              label="Começou na página (opcional)"
              value={firstPage}
              onChangeText={(t) => setFirstPage(onlyDigits(t))}
              hint="Preencha se você já tinha lido uma parte antes de usar o Lido."
              placeholder="0"
              keyboardType="number-pad"
              maxLength={5}
            />
          )}
          <TextField
            label="Parou na página"
            value={endPage}
            onChangeText={changeEndPage}
            error={errors.endPage}
            hint={startHint(knownPage, totalPages)}
            keyboardType="number-pad"
            maxLength={5}
            autoFocus
          />
        </>
      )}
      <TimerCard
        running={timer.running}
        started={timer.started}
        elapsedMs={timer.elapsedMs}
        onToggle={toggleTimer}
        onReset={clearTimer}
      />
      <TextField
        label={isAudio ? 'Minutos ouvidos' : 'Minutos de leitura (opcional)'}
        value={shownMinutes}
        onChangeText={changeMinutes}
        error={errors.minutes}
        hint={timer.running ? 'Preenchido pelo cronômetro. Digitar aqui pausa a contagem.' : undefined}
        keyboardType="number-pad"
        maxLength={4}
        autoFocus={isAudio && !timer.started}
      />
      <FieldGroup label="Quando">
        <ChipGroup options={DAY_OPTIONS} value={dayChoice} onChange={setDayChoice} />
      </FieldGroup>
      {dayChoice === 'other' ? (
        <DateField
          label="Data da leitura"
          value={date}
          onChange={setDate}
          error={errors.date}
          max={toLocalDateString(new Date())}
        />
      ) : null}
      <LocationField
        value={place}
        onChange={setPlace}
        typed={newPlace}
        onChangeTyped={setNewPlace}
      />
      <View style={styles.switchRow}>
        <Text>Terminei o livro</Text>
        <Switch
          accessibilityLabel="Terminei o livro"
          value={finished}
          onValueChange={changeFinished}
          trackColor={{ true: colors.primary, false: colors.border }}
        />
      </View>
      <Button label="Salvar leitura" icon="checkmark" onPress={submit} disabled={submitted} />
    </>
  );
}

/**
 * Cronômetro da sessão. Continua contando com o app fechado; o tempo fica
 * guardado até salvar a leitura ou zerar.
 */
function TimerCard({
  running,
  started,
  elapsedMs,
  onToggle,
  onReset,
}: {
  running: boolean;
  started: boolean;
  elapsedMs: number;
  onToggle: () => void;
  onReset: () => void;
}) {
  if (!started) {
    return (
      <Button
        label="Iniciar cronômetro"
        variant="secondary"
        icon="timer-outline"
        onPress={onToggle}
      />
    );
  }
  return (
    <Card style={styles.timer}>
      <View style={styles.timerText}>
        <Text
          accessibilityRole="timer"
          accessibilityLabel={`Cronômetro: ${formatTimer(elapsedMs)}${running ? '' : ', pausado'}`}
          style={styles.timerValue}>
          {formatTimer(elapsedMs)}
        </Text>
        <Text variant="caption" color="textSecondary">
          {running ? 'Contando. Pode bloquear a tela.' : 'Pausado'}
        </Text>
      </View>
      <IconButton
        icon={running ? 'pause' : 'play'}
        label={running ? 'Pausar cronômetro' : 'Continuar cronômetro'}
        selected={running}
        onPress={onToggle}
      />
      <IconButton icon="refresh" label="Zerar cronômetro" onPress={onReset} />
    </Card>
  );
}

function startHint(previousPage: number | null, totalPages: number | null): string | undefined {
  const total = totalPages === null ? '' : ` de ${totalPages}`;
  if (previousPage !== null) return `Você estava na página ${previousPage}${total}.`;
  return totalPages === null ? undefined : `O livro tem ${totalPages} páginas.`;
}

const styles = StyleSheet.create({
  timer: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  timerText: { flex: 1 },
  // Números de largura fixa, para o tempo não "tremer" a cada segundo.
  timerValue: { ...Typography.number, fontVariant: ['tabular-nums'] },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 48,
  },
});
