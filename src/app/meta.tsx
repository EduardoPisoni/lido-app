import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { DateField, FieldGroup, FormScreen } from '@/components/form';
import { confirmDeleteGoal } from '@/components/goal-card';
import { Button, ChipGroup, Description, Text, TextField } from '@/components/ui';
import { db } from '@/db/client';
import { formatDateBr, parseDateBr, toLocalDateString } from '@/db/dates';
import { getGoal, saveGoal } from '@/db/goals';
import type { Goal } from '@/db/schema';
import { useDbQuery } from '@/db/use-db-query';
import { onlyDigits } from '@/lib/format';
import {
  automaticTitle,
  formatPeriod,
  fullYear,
  monthsPeriod,
  periodKind,
  periodMonths,
  suggestedGoalYear,
  yearPeriod,
  type Period,
  type PeriodKind,
} from '@/lib/goal-period';

/** Os períodos do formulário: o ano inteiro pode ser este ou o próximo. */
type FormKind = PeriodKind | 'nextYear';

const PERIOD_OPTIONS: { value: FormKind; label: string }[] = [
  { value: 'year', label: 'Este ano' },
  { value: 'nextYear', label: 'Próximo ano' },
  { value: 'months', label: 'Por alguns meses' },
  { value: 'date', label: 'Entre duas datas' },
];

/** Cria uma meta geral ou, com `id`, muda uma que ainda não terminou. */
export default function GoalScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const today = toLocalDateString(new Date());
  const goal = useDbQuery((db) => (id ? getGoal(db, Number(id)) : null));

  // Uma meta encerrada é histórico e não muda mais.
  if (id && (!goal || goal.endsOn < today)) {
    return (
      <FormScreen>
        <Text color="textSecondary">Esta meta já terminou ou foi excluída.</Text>
      </FormScreen>
    );
  }
  return <GoalForm goal={goal} today={today} />;
}

type FormErrors = { books?: string; pages?: string; months?: string; start?: string; end?: string };

const INVALID_DATE = 'Data inválida. Use o formato DD/MM/AAAA.';

/** Opção marcada ao editar. Um ano inteiro que não é este nem o próximo abre nas datas. */
function formKind(goal: Goal, thisYear: number): FormKind {
  const year = fullYear(goal);
  if (year === null) return periodKind(goal);
  if (year === thisYear) return 'year';
  return year === thisYear + 1 ? 'nextYear' : 'date';
}

function GoalForm({ goal, today }: { goal: Goal | null; today: string }) {
  const thisYear = Number(today.slice(0, 4));
  const initialKind = goal
    ? formKind(goal, thisYear)
    : suggestedGoalYear(today) === thisYear
      ? 'year'
      : 'nextYear';
  const [title, setTitle] = useState(goal?.title ?? '');
  const [booksText, setBooksText] = useState(goal ? String(goal.booksTarget) : '');
  const [pagesText, setPagesText] = useState(goal?.pagesTarget ? String(goal.pagesTarget) : '');
  const [kind, setKind] = useState<FormKind>(initialKind);
  const [monthsText, setMonthsText] = useState(
    goal && initialKind === 'months' ? String(periodMonths(goal)) : '',
  );
  const [startText, setStartText] = useState(formatDateBr(goal?.startsOn ?? today));
  const [endText, setEndText] = useState(goal ? formatDateBr(goal.endsOn) : '');
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});

  // Por meses, a meta que já existia fora do ano mantém o início; as outras começam hoje.
  const monthsStart = goal && initialKind !== 'year' ? goal.startsOn : today;
  const months = Number(monthsText);
  const startDate = parseDateBr(startText);
  const endDate = parseDateBr(endText);
  const period: Period | null =
    kind === 'year'
      ? yearPeriod(thisYear)
      : kind === 'nextYear'
        ? yearPeriod(thisYear + 1)
        : kind === 'months'
          ? months > 0
            ? monthsPeriod(monthsStart, months)
            : null
          : startDate && endDate && startDate <= endDate
            ? { startsOn: startDate, endsOn: endDate }
            : null;
  const ended = period !== null && period.endsOn < today;

  const close = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/metas');
  };

  const save = () => {
    const booksTarget = Number(booksText);
    const pagesTarget = pagesText ? Number(pagesText) : null;
    const found: FormErrors = {};
    if (booksTarget === 0) found.books = 'Informe quantos livros quer ler.';
    if (pagesTarget === 0) found.pages = 'As páginas precisam ser mais que zero.';
    if (kind === 'months') {
      if (!period) found.months = 'Informe por quantos meses.';
      else if (ended) found.months = 'Com esse prazo, a meta já teria terminado.';
    }
    if (kind === 'date') {
      if (!startText) found.start = 'Informe quando a meta começa.';
      else if (!startDate) found.start = INVALID_DATE;
      if (!endText) found.end = 'Informe até quando vai a meta.';
      else if (!endDate) found.end = INVALID_DATE;
      else if (endDate < today) found.end = 'A data não pode ser no passado.';
      else if (startDate && endDate < startDate) {
        found.end = 'O último dia não pode ser antes do primeiro.';
      }
    }
    setErrors(found);
    if (!period || Object.values(found).some(Boolean)) return;
    setSubmitted(true);
    saveGoal(
      db,
      { ...period, title: title.trim() || null, booksTarget, pagesTarget },
      goal?.id,
    );
    close();
  };

  return (
    <FormScreen>
      <TextField
        label="Título (opcional)"
        icon="flag-outline"
        value={title}
        onChangeText={setTitle}
        placeholder={period ? automaticTitle(period) : 'Ler em fevereiro'}
        autoCapitalize="sentences"
        maxLength={40}
      />
      <FieldGroup label="Período">
        <ChipGroup
          options={PERIOD_OPTIONS}
          value={kind}
          onChange={(next) => {
            setKind(next);
            setErrors((e) => ({ ...e, months: undefined, start: undefined, end: undefined }));
          }}
        />
      </FieldGroup>
      {kind === 'months' ? (
        <TextField
          label="Quantos meses"
          icon="calendar-outline"
          value={monthsText}
          onChangeText={(t) => setMonthsText(onlyDigits(t))}
          error={errors.months}
          keyboardType="number-pad"
          maxLength={2}
        />
      ) : null}
      {kind === 'date' ? (
        <>
          <DateField
            label="Primeiro dia da meta"
            icon="calendar-outline"
            value={startText}
            onChange={setStartText}
            error={errors.start}
            hint="Pode ser antes de hoje, para contar o que você já leu, ou no futuro."
          />
          <DateField
            label="Último dia da meta"
            icon="calendar-outline"
            value={endText}
            onChange={setEndText}
            error={errors.end}
            min={today}
          />
        </>
      ) : null}
      {period && !ended ? (
        <Description>{`${formatPeriod(period)}. Conta tudo o que for lido nesses dias.`}</Description>
      ) : null}
      <TextField
        label="Livros para ler"
        icon="library-outline"
        value={booksText}
        onChangeText={(t) => setBooksText(onlyDigits(t))}
        error={errors.books}
        keyboardType="number-pad"
        maxLength={4}
      />
      <TextField
        label="Páginas para ler (opcional)"
        icon="book-outline"
        value={pagesText}
        onChangeText={(t) => setPagesText(onlyDigits(t))}
        error={errors.pages}
        keyboardType="number-pad"
        maxLength={6}
      />
      <Button label="Salvar meta" icon="checkmark" onPress={save} disabled={submitted} />
      {goal ? (
        <Button
          label="Excluir meta"
          variant="danger"
          icon="trash-outline"
          onPress={() => confirmDeleteGoal(goal, close)}
        />
      ) : null}
    </FormScreen>
  );
}
