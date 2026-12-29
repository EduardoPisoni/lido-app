import { router } from 'expo-router';

import { GoalProgressCard } from '@/components/goal-card';
import { Button, Screen, Text } from '@/components/ui';
import { toLocalDateString } from '@/db/dates';
import { getActiveGoals, getEndedGoals, getUpcomingGoals } from '@/db/goals';
import { useDbQuery } from '@/db/use-db-query';

/** Todas as metas gerais: em andamento, próximas e o histórico. */
export default function GoalsScreen() {
  const today = toLocalDateString(new Date());
  const active = useDbQuery((db) => getActiveGoals(db, today));
  const upcoming = useDbQuery((db) => getUpcomingGoals(db, today));
  const ended = useDbQuery((db) => getEndedGoals(db, today));

  return (
    <Screen title="Metas" subtitle="Quanto você quer ler e em quanto tempo">
      <Button label="Nova meta" icon="add" onPress={() => router.push('/meta')} />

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
