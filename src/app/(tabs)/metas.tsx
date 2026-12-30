import { router } from 'expo-router';

import { BookGoalSummary } from '@/components/book-goal-card';
import { GoalProgressCard } from '@/components/goal-card';
import { Button, Screen, Text } from '@/components/ui';
import { getReadingsWithGoal } from '@/db/books';
import { toLocalDateString } from '@/db/dates';
import { getActiveGoals, getEndedGoals, getUpcomingGoals } from '@/db/goals';
import { getReadingSessions } from '@/db/sessions';
import { useDbQuery } from '@/db/use-db-query';
import { activeBookGoal } from '@/lib/book-goal';

/** Todas as metas: as gerais (em andamento, próximas e o histórico) e as de cada livro. */
export default function GoalsScreen() {
  const today = toLocalDateString(new Date());
  const active = useDbQuery((db) => getActiveGoals(db, today));
  const upcoming = useDbQuery((db) => getUpcomingGoals(db, today));
  const ended = useDbQuery((db) => getEndedGoals(db, today));
  const bookGoals = useDbQuery((db) =>
    getReadingsWithGoal(db)
      .filter((book) => activeBookGoal(book) !== null)
      .map((book) => ({ book, sessions: getReadingSessions(db, book.readingId) })),
  );

  return (
    <Screen title="Metas">
      <Button label="Nova meta" icon="flag-outline" onPress={() => router.push('/meta')} />
      <Button
        label="Nova meta de um livro"
        variant="secondary"
        icon="book-outline"
        onPress={() => router.push('/meta-livro')}
      />

      <Text variant="heading" accessibilityRole="header">
        Em andamento
      </Text>
      {active.length === 0 ? (
        <Text color="textSecondary">
          Nenhuma meta em andamento. Crie uma para este ano, para o próximo, por alguns meses ou
          entre duas datas. Você pode ter várias ao mesmo tempo.
        </Text>
      ) : (
        active.map((goal) => <GoalProgressCard key={goal.id} goal={goal} actions />)
      )}

      {bookGoals.length > 0 ? (
        <>
          <Text variant="heading" accessibilityRole="header">
            Livros
          </Text>
          {bookGoals.map(({ book, sessions }) => (
            <BookGoalSummary key={book.readingId} book={book} sessions={sessions} />
          ))}
        </>
      ) : null}

      {upcoming.length > 0 ? (
        <>
          <Text variant="heading" accessibilityRole="header">
            Próximas
          </Text>
          {upcoming.map((goal) => (
            <GoalProgressCard key={goal.id} goal={goal} actions />
          ))}
        </>
      ) : null}

      {ended.length > 0 ? (
        <>
          <Text variant="heading" accessibilityRole="header">
            Encerradas
          </Text>
          {ended.map((goal) => (
            <GoalProgressCard key={goal.id} goal={goal} actions />
          ))}
        </>
      ) : null}
    </Screen>
  );
}
