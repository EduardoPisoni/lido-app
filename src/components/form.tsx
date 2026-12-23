/**
 * Peças comuns aos formulários (livro e sessão de leitura).
 */
import { useHeaderHeight } from 'expo-router/react-navigation';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text, TextField, type IconName } from '@/components/ui';
import { maskDateBr, parseDateBr, toLocalDateString } from '@/db/dates';
import { Spacing } from '@/theme';

/** Tela de formulário com rolagem, que não deixa o teclado cobrir os campos. */
export function FormScreen({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  return (
    // No iOS a própria ScrollView desvia do teclado, inclusive dentro do modal.
    <KeyboardAvoidingView
      behavior="padding"
      enabled={Platform.OS === 'android'}
      keyboardVerticalOffset={headerHeight}
      style={styles.flex}>
      <ScrollView
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.lg }]}>
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/** Rótulo acima de um campo que não é de texto (ex.: opções). */
export function FieldGroup({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={styles.group}>
      <Text variant="caption" color="textSecondary">
        {label}
      </Text>
      {children}
    </View>
  );
}

/** Campo de data em DD/MM/AAAA, com as barras colocadas sozinhas. */
export function DateField({
  onChange,
  ...rest
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  icon?: IconName;
  error?: string;
  hint?: string;
}) {
  return (
    <TextField
      {...rest}
      onChangeText={(t) => onChange(maskDateBr(t))}
      placeholder="DD/MM/AAAA"
      keyboardType="number-pad"
      maxLength={10}
    />
  );
}

/** Erro de uma data digitada. Campo vazio não é erro. */
export function dateError(text: string): string | undefined {
  if (!text) return undefined;
  const iso = parseDateBr(text);
  if (!iso) return 'Data inválida. Use o formato DD/MM/AAAA.';
  if (iso > toLocalDateString(new Date())) return 'A data não pode ser no futuro.';
  return undefined;
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: Spacing.md, gap: Spacing.md },
  group: { gap: Spacing.xs },
});
