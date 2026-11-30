import { drizzle } from 'drizzle-orm/expo-sqlite';
import { openDatabaseSync } from 'expo-sqlite';

import * as schema from './schema';

export const DATABASE_NAME = 'lido.db';

/** Conexão SQLite do aparelho. O arquivo fica salvo dentro do app. */
export const sqlite = openDatabaseSync(DATABASE_NAME, { enableChangeListener: true });

// O SQLite só respeita as chaves estrangeiras (ex.: apagar sessões junto com a leitura) com isto ligado.
sqlite.execSync('PRAGMA foreign_keys = ON;');

/** Acesso tipado ao banco. Use `db.select()...`, `db.insert()...` etc. */
export const db = drizzle(sqlite, { schema });

export type Database = typeof db;
