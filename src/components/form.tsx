/**
 * Peças comuns aos formulários (livro e sessão de leitura).
 */
import { DateTimePicker } from '@expo/ui/community/datetime-picker';
import { useHeaderHeight } from 'expo-router/react-navigation';
import { useState, type ReactNode } from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconButton, Text, TextField, type IconName } from '@/components/ui';
import {
  formatDateBr,
  maskPartialDate,
  parseDateBr,
  parsePartialDate,
  toLocalDateString,
} from '@/db/dates';
import type { DatePrecision } from '@/db/schema';
import { Spacing, useColors } from '@/theme';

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

/** Meio-dia local: longe da meia-noite, o dia não muda com o horário de verão. */
function noon(isoDate: string): Date {
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
}

/**
 * Campo de data em DD/MM/AAAA, com as barras colocadas sozinhas e um botão que abre
 * o calendário. Com `precision`, pede só o mês e o ano (MM/AAAA) ou só o ano, sem
 * calendário.
 */
export function DateField({
  value,
  onChange,
  precision = null,
  min,
  max,
  ...rest
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  icon?: IconName;
  error?: string;
  hint?: string;
  precision?: DatePrecision | null;
  /** Primeiro e último dia (AAAA-MM-DD) que o calendário oferece */
  min?: string;
  max?: string;
}) {
  const colors = useColors();
  const [open, setOpen] = useState(false);
  const placeholder =
    precision === 'year' ? 'AAAA' : precision === 'month' ? 'MM/AAAA' : 'DD/MM/AAAA';
  // O calendário do Expo UI não existe na web.
  const hasCalendar = precision === null && Platform.OS !== 'web';

  // Abre na data digitada ou, sem ela, em hoje, sempre dentro do que dá para escolher.
  let shown = parseDateBr(value) ?? toLocalDateString(new Date());
  if (min && shown < min) shown = min;
  if (max && shown > max) shown = max;

  return (
    <View style={styles.dateField}>
      <TextField
        {...rest}
        value={value}
        onChangeText={(t) => onChange(maskPartialDate(t, precision))}
        placeholder={placeholder}
        keyboardType="number-pad"
        maxLength={placeholder.length}
        accessory={
          hasCalendar ? (
            <IconButton
              icon="calendar-outline"
              label={`${open ? 'Fechar' : 'Abrir'} calendário: ${rest.label}`}
              selected={open}
              onPress={() => {
                Keyboard.dismiss();
                setOpen(!open);
              }}
            />
          ) : undefined
        }
      />
      {hasCalendar && open ? (
        <DateTimePicker
          mode="date"
          value={noon(shown)}
          minimumDate={min ? noon(min) : undefined}
          maximumDate={max ? noon(max) : undefined}
          // No Android é uma janela, que fecha ao escolher. No iOS fica embaixo do
          // campo e continua aberto, para dar para trocar o mês e o ano à vontade.
          presentation="dialog"
          display={Platform.OS === 'ios' ? 'inline' : 'default'}
          accentColor={colors.primary}
          locale="pt-BR"
          positiveButton={{ label: 'OK' }}
          negativeButton={{ label: 'Cancelar' }}
          onValueChange={(_, date) => {
            onChange(formatDateBr(toLocalDateString(date)));
            if (Platform.OS === 'android') setOpen(false);
          }}
          onDismiss={() => setOpen(false)}
          style={Platform.OS === 'android' ? styles.dialogHost : undefined}
        />
      ) : null}
    </View>
  );
}

/** Erro de uma data digitada. Campo vazio não é erro. */
export function dateError(
  text: string,
  precision: DatePrecision | null = null,
): string | undefined {
  if (!text) return undefined;
  const iso = parsePartialDate(text, precision);
  if (!iso) {
    if (precision === 'year') return 'Ano inválido. Use quatro números.';
    if (precision === 'month') return 'Data inválida. Use o formato MM/AAAA.';
    return 'Data inválida. Use o formato DD/MM/AAAA.';
  }
  if (iso > toLocalDateString(new Date())) return 'A data não pode ser no futuro.';
  return undefined;
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: Spacing.md, gap: Spacing.md },
  group: { gap: Spacing.xs },
  dateField: { gap: Spacing.sm },
  // A janela do Android fica por cima da tela; o componente em si não ocupa espaço.
  dialogHost: { position: 'absolute' },
});
