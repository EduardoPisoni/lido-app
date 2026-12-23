import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Card, Text } from '@/components/ui';
import { saveSynopsis, type ReadingDetails } from '@/db/books';
import { db } from '@/db/client';
import { fetchSynopsis } from '@/lib/book-search';
import { Spacing, type TypographyVariant } from '@/theme';

/** Menos que isto por linha cabe em qualquer celular, então não precisa de "Ver mais". */
const CHARS_PER_LINE = 35;

/** Sinopse cortada em `lines` linhas, com "Ver mais" para abrir o resto. */
export function SynopsisText({
  text,
  lines,
  variant = 'body',
}: {
  text: string;
  lines: number;
  variant?: TypographyVariant;
}) {
  const [open, setOpen] = useState(false);
  const long = text.length > lines * CHARS_PER_LINE || text.split('\n').length > lines;

  return (
    <View>
      <Text variant={variant} color="textSecondary" numberOfLines={long && !open ? lines : undefined}>
        {text}
      </Text>
      {long ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={open ? 'Ver menos da sinopse' : 'Ver mais da sinopse'}
          aria-expanded={open}
          onPress={() => setOpen(!open)}
          style={({ pressed }) => [styles.toggle, pressed && { opacity: 0.7 }]}>
          <Text variant="caption" color="primary">
            {open ? 'Ver menos' : 'Ver mais'}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

/**
 * Sinopse na página do livro. Um livro cadastrado sem ela é procurado na
 * internet ao abrir a página, uma vez só. Sem sinopse, o cartão não aparece.
 */
export function SynopsisCard({ book }: { book: ReadingDetails }) {
  const { bookId, source, externalId, isbn } = book;
  const missing = book.synopsis === null && (externalId !== null || isbn !== null);

  useEffect(() => {
    if (!missing) return;
    const controller = new AbortController();
    fetchSynopsis({ source, externalId, isbn }, controller.signal)
      .then((synopsis) => {
        if (!controller.signal.aborted) saveSynopsis(db, bookId, synopsis);
      })
      .catch(() => {
        // Sem internet ou fonte fora do ar: tenta de novo na próxima vez que abrir.
      });
    return () => controller.abort();
  }, [missing, bookId, source, externalId, isbn]);

  if (!book.synopsis) return null;
  return (
    <Card>
      <Text variant="heading">Sinopse</Text>
      <SynopsisText text={book.synopsis} lines={5} />
    </Card>
  );
}

const styles = StyleSheet.create({
  toggle: {
    alignSelf: 'flex-start',
    minHeight: 44,
    justifyContent: 'center',
    paddingRight: Spacing.md,
  },
});
