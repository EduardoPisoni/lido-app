import { useState } from 'react';
import { StyleSheet, Switch, View } from 'react-native';

import { DateField, FieldGroup, dateError } from '@/components/form';
import { Button, ChipGroup, Text, TextField } from '@/components/ui';
import { parseDateBr, toLocalDateString } from '@/db/dates';
import { findNeighbors } from '@/db/session-plan';
import { getReadingSessions, type ActiveReading, type SessionInput } from '@/db/sessions';
import { useDbQuery } from '@/db/use-db-query';
import { useColors } from '@/theme';

type DayChoice = 'today' | 'yesterday' | 'other';

const DAY_OPTIONS: { value: DayChoice; label: string }[] = [
  { value: 'today', label: 'Hoje' },
  { value: 'yesterday', label: 'Ontem' },
  { value: 'other', label: 'Outro dia' },
];

const MINUTES_IN_DAY = 24 * 60;

const onlyDigits = (text: string) => text.replace(/\D/g, '');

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
  const { readingId, totalPages } = reading;
  const isAudio = reading.format === 'audiobook';
  const existing = useDbQuery((db) => getReadingSessions(db, readingId));

  const [dayChoice, setDayChoice] = useState<DayChoice>('today');
  const [date, setDate] = useState('');
  const [firstPage, setFirstPage] = useState('');
  const [endPage, setEndPage] = useState('');
  const [minutes, setMinutes] = useState('');
  const [finished, setFinished] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [submitted, setSubmitted] = useState(false);

  // Enquanto a data digitada não é válida, usa hoje para mostrar a página de partida.
  const day = resolveDay(dayChoice, date);
  const { previous, next } = findNeighbors(existing, day ?? toLocalDateString(new Date()));

  const changeEndPage = (text: string) => {
    const digits = onlyDigits(text);
    setEndPage(digits);
    // Chegar à última página marca "terminei" sozinho; a pessoa ainda pode desmarcar.
    if (totalPages !== null) setFinished(Number(digits) === totalPages);
  };

  const changeFinished = (value: boolean) => {
    setFinished(value);
    if (value && !endPage && totalPages !== null) setEndPage(String(totalPages));
  };

  const submit = () => {
    const from = previous?.endPage ?? Number(firstPage);
    const to = isAudio ? null : Number(endPage);
    const durationMin = minutes ? Number(minutes) : null;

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

    // Evita registrar duas vezes com um toque repetido enquanto o modal fecha.
    setSubmitted(true);
    onSubmit({ readingId, day, firstPage: from, endPage: to, durationMin, finished });
  };

  return (
    <>
      {isAudio ? null : (
        <>
          {previous ? null : (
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
            hint={startHint(previous?.endPage ?? null, totalPages)}
            keyboardType="number-pad"
            maxLength={5}
            autoFocus
          />
        </>
      )}
      <TextField
        label={isAudio ? 'Minutos ouvidos' : 'Minutos de leitura (opcional)'}
        value={minutes}
        onChangeText={(t) => setMinutes(onlyDigits(t))}
        error={errors.minutes}
        keyboardType="number-pad"
        maxLength={4}
        autoFocus={isAudio}
      />
      <FieldGroup label="Quando">
        <ChipGroup options={DAY_OPTIONS} value={dayChoice} onChange={setDayChoice} />
      </FieldGroup>
      {dayChoice === 'other' ? (
        <DateField label="Data da leitura" value={date} onChange={setDate} error={errors.date} />
      ) : null}
      <View style={styles.switchRow}>
        <Text>Terminei o livro</Text>
        <Switch
          accessibilityLabel="Terminei o livro"
          value={finished}
          onValueChange={changeFinished}
          trackColor={{ true: colors.primary, false: colors.border }}
        />
      </View>
      <Button label="Salvar leitura" onPress={submit} disabled={submitted} />
    </>
  );
}

function startHint(previousPage: number | null, totalPages: number | null): string | undefined {
  const total = totalPages === null ? '' : ` de ${totalPages}`;
  if (previousPage !== null) return `Você estava na página ${previousPage}${total}.`;
  return totalPages === null ? undefined : `O livro tem ${totalPages} páginas.`;
}

const styles = StyleSheet.create({
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 48,
  },
});
