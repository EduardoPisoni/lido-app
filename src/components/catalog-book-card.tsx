import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { BookCover } from '@/components/book-cover';
import { Card, Text } from '@/components/ui';
import type { CatalogBook } from '@/lib/book-search';
import { languageLabel } from '@/lib/languages';
import { Spacing } from '@/theme';

/** Um livro achado na internet. Tocar nos dados escolhe o livro. */
export function CatalogBookCard({
  book,
  shelved,
  onPress,
  children,
}: {
  book: CatalogBook;
  shelved: boolean;
  onPress: () => void;
  /** Vai abaixo dos dados, fora da área que escolhe o livro, para poder ter botões próprios. */
  children?: ReactNode;
}) {
  const details = [
    book.publisher,
    book.year,
    book.totalPages ? `${book.totalPages} páginas` : null,
    languageLabel(book.language),
  ].filter(Boolean);
  return (
    <Card>
      <Pressable
        accessibilityRole="button"
        onPress={onPress}
        style={({ pressed }) => [styles.book, pressed && { opacity: 0.8 }]}>
        <BookCover url={book.coverUrl} />
        <View style={styles.text}>
          <Text variant="bodyStrong">{book.title}</Text>
          {book.subtitle ? <Text variant="caption">{book.subtitle}</Text> : null}
          {book.authors.length > 0 ? (
            <Text color="textSecondary">{book.authors.join(', ')}</Text>
          ) : null}
          {details.length > 0 ? (
            <Text variant="caption" color="textSecondary">
              {details.join(' · ')}
            </Text>
          ) : null}
          {shelved ? (
            <Text variant="caption" color="accentText">
              Já está na sua estante
            </Text>
          ) : null}
        </View>
      </Pressable>
      {children}
    </Card>
  );
}

const styles = StyleSheet.create({
  book: { flexDirection: 'row', gap: Spacing.md },
  text: { flex: 1, gap: Spacing.xs },
});
