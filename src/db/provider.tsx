import { useMigrations } from 'drizzle-orm/expo-sqlite/migrator';
import Storage from 'expo-sqlite/kv-store';
import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import { Spacing, useColors } from '@/theme';

import migrations from '../../drizzle/migrations';
import { db } from './client';
import { hasAnyData, seedSampleData } from './seed';

/** Chave que marca que o app já foi aberto uma vez (para não recriar os exemplos). */
const FIRST_RUN_DONE_KEY = 'lido.firstRunDone';

/**
 * Prepara o banco antes de mostrar o app:
 * 1. Aplica as migrações (cria ou atualiza as tabelas).
 * 2. Na primeira abertura, em modo de desenvolvimento, carrega dados de exemplo.
 */
export function DatabaseProvider({
  children,
  onReady,
}: {
  children: ReactNode;
  onReady?: () => void;
}) {
  const { success, error } = useMigrations(db, migrations);

  useEffect(() => {
    if (!success) return;
    if (__DEV__ && !Storage.getItemSync(FIRST_RUN_DONE_KEY) && !hasAnyData(db)) {
      seedSampleData(db);
    }
    Storage.setItemSync(FIRST_RUN_DONE_KEY, '1');
    onReady?.();
  }, [success, onReady]);

  useEffect(() => {
    if (error) onReady?.();
  }, [error, onReady]);

  if (error) return <DatabaseError message={error.message} />;
  if (!success) return null;
  return children;
}

function DatabaseError({ message }: { message: string }) {
  const colors = useColors();
  return (
    <View style={[styles.error, { backgroundColor: colors.background }]}>
      <Text variant="heading">Não foi possível abrir o banco de dados</Text>
      <Text color="textSecondary">{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  error: { flex: 1, justifyContent: 'center', padding: Spacing.lg, gap: Spacing.sm },
});
