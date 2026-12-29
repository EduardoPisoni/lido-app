import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { BookCover, coverProgress } from '@/components/book-cover';
import { Button, Card, Description, ProgressBar, StatValue, Text } from '@/components/ui';
import type { ReadingDetails } from '@/db/books';
import { formatDateBr } from '@/db/dates';
import type { ExistingSession } from '@/db/session-plan';
import type { BookGoalPlan } from '@/db/stats-math';
import { activeBookGoal, planBookGoal } from '@/lib/book-goal';
import { formatNumber, formatPages } from '@/lib/format';
import { Spacing } from '@/theme';

/** Meta deste livro: páginas por dia e/ou dias para ler, com o andamento de hoje. */
export function BookGoalCard({
  book,
  sessions,
}: {
  book: ReadingDetails;
  sessions: ExistingSession[];
}) {
  const goal = activeBookGoal(book);
  const openForm = () =>
    router.push({ pathname: '/livro/[id]/meta', params: { id: book.readingId } });

  if (!goal) {
    return (
      <Card>
        <Text variant="heading">Meta de leitura</Text>
        <Text color="textSecondary">
          {book.format === 'audiobook'
            ? 'Defina em quantos dias ou até quando quer terminar este livro.'
            : 'Defina quantas páginas quer ler por dia ou até quando quer terminar este livro.'}
        </Text>
        <Button label="Definir meta" variant="secondary" icon="flag-outline" onPress={openForm} />
      </Card>
    );
  }

  const pagesGoal = goal.pagesPerDay;
  const plan = planBookGoal(goal, book, sessions);
  const { deadline, todayTarget, requiredPerDay, pagesToday } = plan;
  // O "~" marca o que foi calculado a partir da meta, e não definido pela pessoa.
  const approx = (value: number, set: boolean) => `${set ? '' : '~'}${formatNumber(value)}`;
  // Com as duas metas, avisa se as páginas por dia não bastam para o prazo.
  const paceTooSlow = pagesGoal !== null && requiredPerDay !== null && requiredPerDay > pagesGoal;

  return (
    <Card>
      <Text variant="heading">Meta de leitura</Text>
      <View style={styles.values}>
        {plan.days !== null ? (
          <View accessible style={styles.value}>
            <StatValue value={approx(plan.days, goal.days !== null || goal.until !== null)} icon="calendar-outline" />
            <Text variant="caption" color="textSecondary">
              {goal.until !== null
                ? plan.days === 1
                  ? 'dia restante'
                  : 'dias restantes'
                : plan.days === 1
                  ? 'dia para ler'
                  : 'dias para ler'}
            </Text>
          </View>
        ) : null}
        {plan.pagesPerDay !== null ? (
          <View accessible style={styles.value}>
            <StatValue value={approx(plan.pagesPerDay, pagesGoal !== null)} icon="book-outline" />
            <Text variant="caption" color="textSecondary">
              {plan.pagesPerDay === 1 ? 'página por dia' : 'páginas por dia'}
            </Text>
          </View>
        ) : null}
      </View>

      {todayTarget !== null ? (
        <TodayGoal pagesToday={pagesToday} target={todayTarget} />
      ) : null}

      {deadline ? (
        <Text color="textSecondary">
          {`${deadlineText(deadline, goal.days)}${
            deadline.late ? ' Você pode definir outro em Editar meta.' : ''
          }`}
        </Text>
      ) : null}
      {paceTooSlow ? (
        <Text color="accentText">
          {`Para terminar no prazo, leia ${formatPages(requiredPerDay)} por dia.`}
        </Text>
      ) : null}
      {book.status === 'want_to_read' ? (
        <Description>
          {goal.until === null
            ? 'A meta começa a contar quando você começar a ler.'
            : 'O prazo já está valendo. As páginas por dia supõem que você comece hoje.'}
        </Description>
      ) : null}

      <Button label="Editar meta" variant="secondary" icon="flag-outline" onPress={openForm} />
    </Card>
  );
}

function deadlineText(deadline: NonNullable<BookGoalPlan['deadline']>, days: number | null) {
  const day = formatDateBr(deadline.day);
  if (deadline.late) return `O prazo terminou em ${day}.`;
  if (deadline.dayNumber === null || days === null) return `Até ${day}.`;
  return `Dia ${formatNumber(deadline.dayNumber)} de ${formatNumber(days)}, até ${day}.`;
}

/** A meta de um livro em poucas linhas, na aba Metas. Tocar abre a página do livro. */
export function BookGoalSummary({
  book,
  sessions,
}: {
  book: ReadingDetails;
  sessions: ExistingSession[];
}) {
  const goal = activeBookGoal(book);
  if (!goal) return null;
  const { deadline, pagesPerDay, todayTarget, pagesToday } = planBookGoal(goal, book, sessions);
  const waiting = book.status === 'want_to_read';
  const details = [
    // Em leitura, a barra de hoje já diz as páginas.
    pagesPerDay !== null && todayTarget === null ? `${formatPages(pagesPerDay)} por dia.` : null,
    deadline
      ? deadlineText(deadline, goal.days)
      : goal.days !== null
        ? `${formatNumber(goal.days)} ${goal.days === 1 ? 'dia' : 'dias'} para ler.`
        : null,
    waiting ? 'Ainda não começou.' : null,
  ].filter(Boolean);
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push({ pathname: '/livro/[id]', params: { id: book.readingId } })}
      style={({ pressed }) => pressed && { opacity: 0.8 }}>
      <Card style={styles.summary}>
        <BookCover url={book.coverUrl} color={book.coverColor} progress={coverProgress(book)} />
        <View style={styles.summaryText}>
          <Text variant="heading">{book.title}</Text>
          {todayTarget !== null ? <TodayGoal pagesToday={pagesToday} target={todayTarget} /> : null}
          {details.length > 0 ? (
            <Text variant="caption" color="textSecondary">
              {details.join(' ')}
            </Text>
          ) : null}
        </View>
      </Card>
    </Pressable>
  );
}

/** Barra da meta de hoje de um livro: páginas lidas hoje e quantas são a meta. */
export function TodayGoal({ pagesToday, target }: { pagesToday: number; target: number }) {
  const reached = pagesToday >= target;
  return (
    <View style={styles.today}>
      <ProgressBar goal value={pagesToday / target} />
      <Text variant="caption" color={reached ? 'accentText' : 'textSecondary'}>
        {reached ? (
          `Meta de hoje alcançada! ${formatPages(pagesToday)}.`
        ) : (
          <>
            {'Meta de hoje: '}
            <Text variant="captionStrong">{formatNumber(pagesToday)}</Text>
            {` de ${formatPages(target)}`}
          </>
        )}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  values: { flexDirection: 'row', gap: Spacing.md },
  value: { flex: 1, gap: Spacing.xs },
  today: { gap: Spacing.xs },
  summary: { flexDirection: 'row', gap: Spacing.md },
  summaryText: { flex: 1, gap: Spacing.sm },
});
