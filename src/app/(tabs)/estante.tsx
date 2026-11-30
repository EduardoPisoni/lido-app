import { StyleSheet, View } from 'react-native';

import { Card, Screen, Text } from '@/components/ui';
import { getShelfCounts } from '@/db/stats';
import { useDbQuery } from '@/db/use-db-query';
import { Spacing } from '@/theme';

const SHELVES = [
  { key: 'reading', label: 'Lendo' },
  { key: 'want_to_read', label: 'Quero ler' },
  { key: 'read', label: 'Lidos' },
  { key: 'abandoned', label: 'Abandonados' },
] as const;

export default function ShelfScreen() {
  const counts = useDbQuery((db) => getShelfCounts(db));

  return (
    <Screen title="Estante" subtitle="Seus livros por status">
      <Card>
        {SHELVES.map((shelf) => (
          <View key={shelf.key} style={styles.row}>
            <Text>{shelf.label}</Text>
            <Text variant="bodyStrong">{counts[shelf.key]}</Text>
          </View>
        ))}
      </Card>
      <Text variant="caption" color="textSecondary">
        Em breve: lista de livros, busca no Google Books e cadastro manual (Semana 2).
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: Spacing.xs,
  },
});
