import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Button, Card, ProgressBar, Screen, StatTile, Text } from '@/components/ui';
import { getCurrentReading, getCurrentStreak, getYearSummary } from '@/db/stats';
import { useDbQuery } from '@/db/use-db-query';
import { Spacing } from '@/theme';

export default function TodayScreen() {
  const year = new Date().getFullYear();
  const current = useDbQuery((db) => getCurrentReading(db));
  const streak = useDbQuery((db) => getCurrentStreak(db));
  const summary = useDbQuery((db) => getYearSummary(db, year));

  return (
    <Screen title="Hoje" subtitle="Seu livro atual e a sequência de leitura">
      <Card>
        <Text variant="caption" color="textSecondary">
          LENDO AGORA
        </Text>
        {current ? (
          <>
            <Text variant="heading">{current.title}</Text>
            <Text color="textSecondary">{current.authors.join(', ')}</Text>
            {current.totalPages ? (
              <View style={styles.progress}>
                <ProgressBar value={current.currentPage / current.totalPages} />
                <Text variant="caption" color="textSecondary">
                  Página {current.currentPage} de {current.totalPages}
                </Text>
              </View>
            ) : null}
          </>
        ) : (
          <Text color="textSecondary">Nenhum livro em leitura. Adicione um na Estante.</Text>
        )}
        <Button label="Registrar leitura" onPress={() => router.push('/registrar')} />
      </Card>

      <View style={styles.row}>
        <StatTile value={streak} label={streak === 1 ? 'dia seguido' : 'dias seguidos'} />
        <StatTile value={summary.booksRead} label={`livros lidos em ${year}`} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  progress: { gap: Spacing.xs, marginVertical: Spacing.sm },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.md },
});
