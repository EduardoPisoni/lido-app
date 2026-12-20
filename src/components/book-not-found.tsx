import { router } from 'expo-router';
import { View } from 'react-native';

import { Button, Text } from '@/components/ui';
import { Spacing } from '@/theme';

export function BookNotFound() {
  return (
    <View style={{ padding: Spacing.md, gap: Spacing.md }}>
      <Text color="textSecondary">Este livro não está mais na sua estante.</Text>
      <Button
        label="Ir para a Estante"
        variant="secondary"
        onPress={() => router.dismissTo('/estante')}
      />
    </View>
  );
}
