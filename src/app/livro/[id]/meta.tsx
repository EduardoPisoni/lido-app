import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { BookNotFound } from '@/components/book-not-found';
import { DateField, FieldGroup, FormScreen } from '@/components/form';
import { Button, ChipGroup, Description, Text, TextField } from '@/components/ui';
import { getReadingDetails, setReadingGoal, type ReadingDetails } from '@/db/books';
import { db } from '@/db/client';
import { formatDateBr, parseDateBr, toLocalDateString } from '@/db/dates';
import type { ExistingSession } from '@/db/session-plan';
import { getReadingSessions } from '@/db/sessions';
import { daysInclusive, type BookGoal } from '@/db/stats-math';
import { useDbQuery } from '@/db/use-db-query';
import { planBookGoal, readingStartDay } from '@/lib/book-goal';
import { formatNumber, formatPages, onlyDigits } from '@/lib/format';

type DeadlineKind = 'none' | 'days' | 'date';

const DEADLINE_OPTIONS: { value: DeadlineKind; label: string }[] = [
  { value: 'none', label: 'Sem prazo' },
  { value: 'days', label: 'Em alguns dias' },
  { value: 'date', label: 'Até uma data' },
];

/** Meta de um livro: páginas por dia, um prazo (em dias ou até uma data) ou os dois. */
export default function BookGoalScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const book = useDbQuery((db) => getReadingDetails(db, Number(id)));
  const sessions = useDbQuery((db) => getReadingSessions(db, Number(id)));

  if (!book) return <BookNotFound />;
  return <GoalForm book={book} sessions={sessions} />;
}

type Errors = { pages?: string; deadline?: string; days?: string; until?: string };

function GoalForm({ book, sessions }: { book: ReadingDetails; sessions: ExistingSession[] }) {
  const audiobook = book.format === 'audiobook';
  const [pagesText, setPagesText] = useState(
    !audiobook && book.goalPagesPerDay ? String(book.goalPagesPerDay) : '',
  );
  const [daysText, setDaysText] = useState(book.goalDays ? String(book.goalDays) : '');
  const [untilText, setUntilText] = useState(book.goalUntil ? formatDateBr(book.goalUntil) : '');
  const [deadline, setDeadline] = useState<DeadlineKind>(
    book.goalUntil ? 'date' : book.goalDays ? 'days' : 'none',
  );
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState<Errors>({});

  const today = toLocalDateString(new Date());
  const until = deadline === 'date' ? parseDateBr(untilText) : null;
  const goal: BookGoal = {
    pagesPerDay: pagesText ? Number(pagesText) : null,
    days: deadline === 'days' && daysText ? Number(daysText) : null,
    until,
  };
  const startDay = readingStartDay(book, sessions);
  const dayNumber = startDay
    ? Math.max(1, daysInclusive(startDay, today))
    : 1;

  const close = () => {
    if (router.canGoBack()) router.back();
  };

  const save = () => {
    const next: Errors = {};
    if (goal.pagesPerDay === 0) next.pages = 'As páginas precisam ser mais que zero.';
    if (deadline === 'days' && goal.days === null) {
      next.days = 'Informe em quantos dias quer ler.';
    } else if (goal.days === 0) {
      next.days = 'Os dias precisam ser mais que zero.';
    } else if (goal.days !== null && goal.days < dayNumber) {
      next.days = `Você já está no dia ${formatNumber(dayNumber)} desta leitura. Use pelo menos ${formatNumber(dayNumber)}.`;
    }
    if (deadline === 'date') {
      if (!untilText) next.until = 'Informe até quando quer ler.';
      else if (!until) next.until = 'Data inválida. Use o formato DD/MM/AAAA.';
      else if (until < today) next.until = 'A data não pode ser no passado.';
    }
    if (deadline === 'none' && goal.pagesPerDay === null) {
      if (audiobook) next.deadline = 'Escolha um prazo.';
      else next.pages = 'Informe as páginas por dia, um prazo ou os dois.';
    }
    setErrors(next);
    if (Object.values(next).some(Boolean)) return;
    setSubmitted(true);
    setReadingGoal(db, book.readingId, goal);
    close();
  };

  const remove = () => {
    setSubmitted(true);
    setReadingGoal(db, book.readingId, { pagesPerDay: null, days: null, until: null });
    close();
  };

  return (
    <FormScreen>
      <Text variant="heading">{book.title}</Text>
      {audiobook ? null : (
        <TextField
          label="Páginas por dia (opcional)"
          value={pagesText}
          onChangeText={(t) => setPagesText(onlyDigits(t))}
          error={errors.pages}
          keyboardType="number-pad"
          maxLength={4}
        />
      )}
      <FieldGroup label="Prazo">
        <ChipGroup
          options={DEADLINE_OPTIONS}
          value={deadline}
          onChange={(next) => {
            setDeadline(next);
            setErrors({});
          }}
        />
        {errors.deadline ? (
          <Text variant="caption" color="accentText" accessibilityLiveRegion="polite">
            {errors.deadline}
          </Text>
        ) : null}
      </FieldGroup>
      {deadline === 'date' ? (
        <DateField
          label="Ler até"
          value={untilText}
          onChange={setUntilText}
          error={errors.until}
          min={today}
        />
      ) : null}
      {deadline === 'days' ? (
        <TextField
          label="Dias para ler"
          value={daysText}
          onChangeText={(t) => setDaysText(onlyDigits(t))}
          error={errors.days}
          hint={
            startDay
              ? `Contando desde ${formatDateBr(startDay)}, quando você começou. Hoje é o dia ${formatNumber(dayNumber)}.`
              : 'Contando a partir do dia em que você começar a ler.'
          }
          keyboardType="number-pad"
          maxLength={4}
        />
      ) : null}
      <GoalPreview goal={goal} book={book} sessions={sessions} />
      <Button label="Salvar meta" icon="checkmark" onPress={save} disabled={submitted} />
      {book.goalPagesPerDay !== null || book.goalDays !== null || book.goalUntil !== null ? (
        <Button
          label="Remover meta"
          variant="danger"
          icon="trash-outline"
          onPress={remove}
          disabled={submitted}
        />
      ) : null}
    </FormScreen>
  );
}

/** O que a meta digitada significa na prática, antes de salvar. */
function GoalPreview({
  goal,
  book,
  sessions,
}: {
  goal: BookGoal;
  book: ReadingDetails;
  sessions: ExistingSession[];
}) {
  // Com um campo em zero não há conta a fazer.
  if (goal.pagesPerDay === 0 || goal.days === 0) return null;
  const { days, requiredPerDay } = planBookGoal(goal, book, sessions);
  const lines: string[] = [];
  if (goal.pagesPerDay !== null && goal.days === null && goal.until === null && days !== null) {
    lines.push(`Nesse ritmo, faltam cerca de ${days === 1 ? '1 dia' : `${formatNumber(days)} dias`}.`);
  }
  if (requiredPerDay) {
    lines.push(`Para cumprir o prazo, leia cerca de ${formatPages(requiredPerDay)} por dia.`);
  }
  return lines.length > 0 ? <Description>{lines.join(' ')}</Description> : null;
}
