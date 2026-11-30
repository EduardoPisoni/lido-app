import { addDatabaseChangeListener } from 'expo-sqlite';
import { useEffect, useMemo, useState } from 'react';

import { db, type Database } from './client';

/**
 * Executa uma consulta ao banco e refaz automaticamente quando algum dado muda
 * (por exemplo, ao salvar uma sessão).
 *
 * Exemplo: `const resumo = useDbQuery((db) => getYearSummary(db, ano));`
 */
export function useDbQuery<T>(query: (db: Database) => T): T {
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const subscription = addDatabaseChangeListener(() => setVersion((v) => v + 1));
    return () => subscription.remove();
  }, []);

  // `version` muda a cada alteração no banco e força a consulta a rodar de novo.
  return useMemo(() => {
    void version;
    return query(db);
  }, [version, query]);
}
