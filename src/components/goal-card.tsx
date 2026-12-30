/**
 * Cartões das metas gerais de leitura, usados em Metas, Hoje e Estatísticas.
 */
import { router } from 'expo-router';
import { Alert, StyleSheet, View } from 'react-native';

import { Button, Card, IconButton, ProgressBar, Text } from '@/components/ui';
import { db } from '@/db/client';
import { formatDateBr, toLocalDateString } from '@/db/dates';
import { deleteGoal, type GoalProgress } from '@/db/goals';
import type { Goal } from '@/db/schema';
import { booksBehindGoal } from '@/db/stats-math';
import { formatBooks, formatNumber, formatPages } from '@/lib/format';
import { formatPeriod, fullYear, goalTitle } from '@/lib/goal-period';
import { Spacing } from '@/theme';

export function confirmDeleteGoal(goal: Goal, onDeleted?: () => void) {
  const name = goal.title ? `meta "${goal.title}"` : goalTitle(goal).toLowerCase();
  Alert.alert(`Excluir a ${name}?`, 'Ela também sai do histórico.', [
    { text: 'Cancelar', style: 'cancel' },
    {
      text: 'Excluir',
      style: 'destructive',
      onPress: () => {
        // Sai da tela antes de apagar, para ela não aparecer sem a meta.
        onDeleted?.();
        deleteGoal(db, goal.id);
      },
    },
  ]);
}

/** Metas em andamento, juntas num cartão só para não alongar a aba Hoje. */
export function ActiveGoalsCard({ goals }: { goals: GoalProgress[] }) {
  const today = toLocalDateString(new Date());
  return (
    <Card style={styles.list}>
      {goals.map((goal) => (
        <View key={goal.id} style={styles.goal}>
          <Text variant="heading">{goalTitle(goal)}</Text>
          <ProgressBar goal value={goal.booksRead / goal.booksTarget} />
          <Progress done={goal.booksRead} target={formatBooks(goal.booksTarget)} />
          <GoalPace goal={goal} today={today} />
        </View>
      ))}
      <GoalsButton label="Ver metas" />
    </Card>
  );
}

/** "3 de 12 livros", com o que já foi lido em negrito e mais escuro. */
function Progress({ done, target }: { done: number; target: string }) {
  return (
    <Text color="textSecondary">
      <Text variant="bodyStrong">{formatNumber(done)}</Text>
      {` de ${target}`}
    </Text>
  );
}

/** Situação de uma meta em andamento diante do ritmo esperado. */
function GoalPace({ goal, today }: { goal: GoalProgress; today: string }) {
  if (goal.booksRead >= goal.booksTarget) return <GoalReached />;
  const behind = booksBehindGoal(goal.booksRead, goal, today);
  return (
    <Text variant="caption" color="textSecondary">
      {behind === 0
        ? 'No ritmo para a meta.'
        : `${formatBooks(behind)} abaixo do ritmo para a meta.`}
    </Text>
  );
}

/** Resultado de uma meta que acabou há pouco. */
export function EndedGoalCard({ goal }: { goal: GoalProgress }) {
  const reached = goal.booksRead >= goal.booksTarget;
  return (
    <Card>
      <Text variant="heading">{reached ? 'Meta alcançada! 🎉' : 'Sua meta terminou'}</Text>
      {goal.title ? <Text variant="bodyStrong">{goal.title}</Text> : null}
      <Text color="textSecondary">
        {formatPeriod(goal)}
      </Text>
      <Progress done={goal.booksRead} target={formatBooks(goal.booksTarget)} />
      <GoalsButton label="Ver metas" />
    </Card>
  );
}

/**
 * Livros e páginas de uma meta. Com `actions`, traz o botão de editar ou, se ela já
 * terminou, o de excluir.
 */
export function GoalProgressCard({
  goal,
  actions = false,
}: {
  goal: GoalProgress;
  actions?: boolean;
}) {
  const today = toLocalDateString(new Date());
  const ended = goal.endsOn < today;
  const title = goalTitle(goal);
  return (
    <Card>
      <View style={styles.header}>
        <Text variant="heading" style={styles.title}>
          {title}
        </Text>
        {actions ? (
          <IconButton
            small
            icon={ended ? 'trash-outline' : 'create-outline'}
            label={`${ended ? 'Excluir' : 'Editar'} ${title}`}
            onPress={() =>
              ended
                ? confirmDeleteGoal(goal)
                : router.push({ pathname: '/meta', params: { id: goal.id } })
            }
          />
        ) : null}
      </View>
      {/* O título automático de uma meta anual já diz o período. */}
      {goal.title || fullYear(goal) === null ? (
        <Text variant="caption" color="textSecondary">
          {`${formatPeriod(goal)}${ended ? ' · Encerrada' : ''}`}
        </Text>
      ) : null}
      <ProgressBar goal ended={ended} value={goal.booksRead / goal.booksTarget} />
      <Progress done={goal.booksRead} target={formatBooks(goal.booksTarget)} />
      {ended ? (
        goal.booksRead >= goal.booksTarget ? (
          <GoalReached />
        ) : null
      ) : goal.startsOn > today ? (
        <Text variant="caption" color="textSecondary">
          {`Começa em ${formatDateBr(goal.startsOn)}.`}
        </Text>
      ) : (
        <GoalPace goal={goal} today={today} />
      )}
      {goal.pagesTarget ? (
        <>
          <ProgressBar goal ended={ended} value={goal.pagesRead / goal.pagesTarget} />
          <Progress done={goal.pagesRead} target={formatPages(goal.pagesTarget)} />
          {goal.pagesRead >= goal.pagesTarget ? <GoalReached /> : null}
        </>
      ) : null}
    </Card>
  );
}

/** Convite para quem não tem meta em andamento. */
export function NoGoalCard() {
  return (
    <Card>
      <Text variant="heading">Meta de leitura</Text>
      <Text color="textSecondary">Você não tem uma meta em andamento.</Text>
      <GoalsButton label="Definir meta" />
    </Card>
  );
}

function GoalsButton({ label }: { label: string }) {
  return (
    <Button
      label={label}
      variant="secondary"
      icon="flag-outline"
      onPress={() => router.navigate('/metas')}
    />
  );
}

function GoalReached() {
  return (
    <Text variant="caption" color="accentText">
      Meta alcançada! 🎉
    </Text>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  title: { flex: 1 },
  list: { gap: Spacing.lg },
  goal: { gap: Spacing.sm },
});
