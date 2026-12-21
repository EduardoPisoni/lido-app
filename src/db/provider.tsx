import { useMigrations } from 'drizzle-orm/expo-sqlite/migrator';
import Storage from 'expo-sqlite/kv-store';
import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import { skipWelcome } from '@/lib/welcome';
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
 * 3. Decide se as boas-vindas aparecem.
 */
export function DatabaseProvider({
  children,
  onReady,
}: {
  children: ReactNode;
  onReady?: () => void;
}) {
  const { success, error } = useMigrations(db, migrations);
  // Roda antes de mostrar as telas, para que as abas e as boas-vindas já
  // encontrem os dados prontos.
  if (success) prepareFirstRun();

  useEffect(() => {
    if (success || error) onReady?.();
  }, [success, error, onReady]);

  if (error) return <DatabaseError message={error.message} />;
  if (!success) return null;
  return children;
}

let prepared = false;

/** Dados de exemplo e boas-vindas. Roda uma vez por abertura do app. */
function prepareFirstRun() {
  if (prepared) return;
  prepared = true;
  const firstRun = !Storage.getItemSync(FIRST_RUN_DONE_KEY);
  if (__DEV__ && firstRun && !hasAnyData(db)) {
    seedSampleData(db);
  }
  // Boas-vindas só para quem começa do zero: quem já usava o app (ou tem os
  // dados de exemplo) segue direto para as abas.
  if (!firstRun || hasAnyData(db)) skipWelcome();
  Storage.setItemSync(FIRST_RUN_DONE_KEY, '1');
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
