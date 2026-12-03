import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Chip, Text, TextField } from '@/components/ui';
import { db } from '@/db/client';
import { addBookToShelf } from '@/db/library';
import { BOOK_FORMATS, type BookFormat, type ReadingStatus } from '@/db/schema';
import { parseIsbn } from '@/lib/book-search';
import { FORMAT_LABEL, SHELVES } from '@/lib/reading-status';
import { Spacing, useColors } from '@/theme';

/** Cadastro manual, para quando a busca não encontra o livro. */
export default function ManualBookScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ titulo?: string; isbn?: string }>();

  const [title, setTitle] = useState(params.titulo ?? '');
  const [authors, setAuthors] = useState('');
  const [pages, setPages] = useState('');
  const [isbn, setIsbn] = useState(params.isbn ?? '');
  const [format, setFormat] = useState<BookFormat>('physical');
  const [status, setStatus] = useState<ReadingStatus>('want_to_read');
  const [error, setError] = useState<string | null>(null);

  const save = () => {
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setError('Informe o título.');
      return;
    }
    const totalPages = pages.trim() ? Number.parseInt(pages, 10) : null;
    if (format !== 'audiobook' && pages.trim() && (!totalPages || totalPages <= 0)) {
      setError('O número de páginas precisa ser maior que zero.');
      return;
    }
    if (isbn.trim() && !parseIsbn(isbn)) {
      setError('ISBN inválido. Use 10 ou 13 dígitos.');
      return;
    }

    const readingId = addBookToShelf(
      db,
      {
        title: cleanTitle,
        authors: authors
          .split(',')
          .map((a) => a.trim())
          .filter(Boolean),
        isbn: isbn.trim() ? parseIsbn(isbn) : null,
        totalPages: format === 'audiobook' ? null : totalPages,
        coverUrl: null,
        genres: [],
        defaultFormat: format,
        source: 'manual',
        externalId: null,
      },
      status,
    );
    // Fecha a busca e o cadastro e abre o livro recém-criado sobre a Estante.
    router.dismissAll();
    router.push({ pathname: '/livro/[id]', params: { id: String(readingId) } });
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.xl }]}>
        <TextField label="Título *" value={title} onChangeText={setTitle} autoFocus={!title} />
        <TextField
          label="Autores (separe por vírgula)"
          value={authors}
          onChangeText={setAuthors}
          autoCapitalize="words"
        />

        <View style={styles.group}>
          <Text variant="caption" color="textSecondary">
            Formato
          </Text>
          <View style={styles.chips}>
            {BOOK_FORMATS.map((f) => (
              <Chip key={f} label={FORMAT_LABEL[f]} selected={format === f} onPress={() => setFormat(f)} />
            ))}
          </View>
        </View>

        {format !== 'audiobook' ? (
          <TextField
            label="Total de páginas"
            value={pages}
            onChangeText={(t) => setPages(t.replace(/\D/g, ''))}
            keyboardType="number-pad"
            placeholder="Ex.: 256"
          />
        ) : null}
        <TextField
          label="ISBN (opcional)"
          value={isbn}
          onChangeText={setIsbn}
          keyboardType="number-pad"
          autoCorrect={false}
        />

        <View style={styles.group}>
          <Text variant="caption" color="textSecondary">
            Colocar na estante como
          </Text>
          <View style={styles.chips}>
            {SHELVES.filter((s) => s.status !== 'abandoned').map((s) => (
              <Chip
                key={s.status}
                label={s.status === 'read' ? 'Já li' : s.label}
                selected={status === s.status}
                onPress={() => setStatus(s.status)}
              />
            ))}
          </View>
        </View>

        {error ? (
          <Text color="accentText" accessibilityLiveRegion="polite">
            {error}
          </Text>
        ) : null}
        <Button label="Salvar livro" onPress={save} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.md, gap: Spacing.md },
  group: { gap: Spacing.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
});
