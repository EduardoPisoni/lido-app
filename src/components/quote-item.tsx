import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import { formatDateBr, toLocalDateString } from '@/db/dates';
import type { QuoteWithBook } from '@/db/notes';
import { Radius, Spacing, useColors } from '@/theme';

/**
 * Uma citação com o livro de onde veio, no mesmo visual das citações na página
 * do livro (barra amarela à esquerda). Tocar abre a página do livro.
 */
export function QuoteItem({ quote }: { quote: QuoteWithBook }) {
  const colors = useColors();
  const details = [quote.title];
  if (quote.page !== null) details.push(`p. ${quote.page}`);
  // created_at fica em UTC; a data mostrada é a do dia local.
  details.push(formatDateBr(toLocalDateString(new Date(quote.createdAt))));

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint="Abre a página do livro"
      onPress={() => router.push({ pathname: '/livro/[id]', params: { id: quote.readingId } })}
      style={({ pressed }) => [
        styles.quote,
        { borderLeftColor: colors.accent },
        pressed && { opacity: 0.8 },
      ]}>
      <View style={styles.text}>
        <Text style={styles.italic}>{`“${quote.text}”`}</Text>
        <Text variant="caption" color="textSecondary">
          {details.join(' · ')}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  quote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    borderLeftWidth: 3,
    borderRadius: Radius.sm / 2,
    paddingLeft: Spacing.md,
    paddingVertical: Spacing.xs,
  },
  text: { flex: 1, gap: Spacing.xs },
  italic: { fontStyle: 'italic' },
});
