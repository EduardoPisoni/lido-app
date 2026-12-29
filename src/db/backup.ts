/**
 * Backup restaurável: um arquivo JSON com todas as linhas de todas as tabelas.
 *
 * Diferente do CSV (feito para planilha), este arquivo volta para o app: em
 * Ajustes, "Restaurar backup" substitui todos os dados do celular pelos do
 * arquivo. Os ids são mantidos, então as ligações entre tabelas continuam
 * valendo.
 *
 * Ao mudar o schema, atualize as colunas em TABLES. Se um backup antigo não
 * puder mais ser lido como está, suba BACKUP_FORMAT_VERSION e converta os
 * arquivos antigos em parseBackup.
 */
import { yearPeriod } from '@/lib/goal-period';

import type { Database } from './client';
import {
  BOOK_FORMATS,
  BOOK_SOURCES,
  COVER_COLOR_KEYS,
  DATE_PRECISIONS,
  NOTE_KINDS,
  OWNERSHIPS,
  READING_STATUSES,
  SESSION_LOCATIONS,
  books,
  goals,
  locations,
  notes,
  readings,
  sessions,
} from './schema';
import { deleteAllRows } from './seed';

export const BACKUP_FORMAT_VERSION = 3;
const BACKUP_APP = 'lido';

/** Tipo de cada coluna, para conferir o arquivo antes de tocar no banco. */
type Column =
  | { kind: 'int' | 'text' | 'strings'; nullable: boolean }
  | { kind: 'enum'; values: readonly string[]; nullable: boolean };

const int = { kind: 'int', nullable: false } as const;
const intOrNull = { kind: 'int', nullable: true } as const;
const text = { kind: 'text', nullable: false } as const;
const textOrNull = { kind: 'text', nullable: true } as const;
const strings = { kind: 'strings', nullable: false } as const;
const oneOf = (values: readonly string[], nullable = false) =>
  ({ kind: 'enum', values, nullable }) as const;

/** Na ordem em que precisam ser inseridas (quem é referenciado vem antes). */
const TABLES = {
  books: {
    table: books,
    label: 'livro',
    columns: {
      id: int,
      title: text,
      authors: strings,
      isbn: textOrNull,
      totalPages: intOrNull,
      coverUrl: textOrNull,
      genres: strings,
      defaultFormat: oneOf(BOOK_FORMATS),
      source: oneOf(BOOK_SOURCES),
      externalId: textOrNull,
      synopsis: textOrNull,
      ownership: oneOf(OWNERSHIPS, true),
      coverColor: oneOf(COVER_COLOR_KEYS, true),
      createdAt: text,
    },
  },
  readings: {
    table: readings,
    label: 'leitura',
    columns: {
      id: int,
      bookId: int,
      status: oneOf(READING_STATUSES),
      startedOn: textOrNull,
      finishedOn: textOrNull,
      finishedPrecision: oneOf(DATE_PRECISIONS, true),
      rating: intOrNull,
      format: oneOf(BOOK_FORMATS, true),
      initialPage: intOrNull,
      goalPagesPerDay: intOrNull,
      goalDays: intOrNull,
      goalUntil: textOrNull,
      createdAt: text,
    },
  },
  locations: {
    table: locations,
    label: 'local',
    columns: { id: int, name: text, createdAt: text },
  },
  sessions: {
    table: sessions,
    label: 'sessão',
    columns: {
      id: int,
      readingId: int,
      startedAt: text,
      timeZone: text,
      utcOffsetMin: int,
      startPage: intOrNull,
      endPage: intOrNull,
      durationMin: intOrNull,
      location: oneOf(SESSION_LOCATIONS, true),
      locationId: intOrNull,
      createdAt: text,
    },
  },
  goals: {
    table: goals,
    label: 'meta',
    columns: {
      id: int,
      startsOn: text,
      endsOn: text,
      title: textOrNull,
      booksTarget: int,
      pagesTarget: intOrNull,
    },
  },
  notes: {
    table: notes,
    label: 'anotação',
    columns: {
      id: int,
      bookId: int,
      kind: oneOf(NOTE_KINDS),
      text: text,
      page: intOrNull,
      createdAt: text,
    },
  },
} as const satisfies Record<
  string,
  { table: unknown; label: string; columns: Record<string, Column> }
>;

type TableName = keyof typeof TABLES;
const TABLE_NAMES = Object.keys(TABLES) as TableName[];

type Row = Record<string, unknown>;

export type Backup = {
  app: typeof BACKUP_APP;
  formatVersion: number;
  /** Quando o backup foi feito, em UTC (ISO) */
  exportedAt: string;
  tables: Record<TableName, Row[]>;
};

/** Quantas linhas o backup tem de cada tabela. */
export type BackupCounts = Record<TableName, number>;

/** Erro com mensagem pronta para mostrar a quem usa o app. */
export class BackupError extends Error {}

/** Lê todas as tabelas e monta o conteúdo do arquivo. */
export function createBackup(db: Database, now = new Date()): Backup {
  const tables = {} as Backup['tables'];
  for (const name of TABLE_NAMES) {
    tables[name] = db.select().from(TABLES[name].table).all();
  }
  return { app: BACKUP_APP, formatVersion: BACKUP_FORMAT_VERSION, exportedAt: now.toISOString(), tables };
}

export function countRows(backup: Backup): BackupCounts {
  const counts = {} as BackupCounts;
  for (const name of TABLE_NAMES) counts[name] = backup.tables[name].length;
  return counts;
}

/**
 * Confere o texto de um arquivo de backup. Lança BackupError com a explicação
 * se não for um backup do Lido ou se alguma linha estiver estranha.
 */
export function parseBackup(content: string): Backup {
  let data: unknown;
  try {
    data = JSON.parse(content);
  } catch {
    throw new BackupError('Este arquivo não é um backup do Lido.');
  }
  if (!isObject(data) || data.app !== BACKUP_APP) {
    throw new BackupError('Este arquivo não é um backup do Lido.');
  }
  const version = data.formatVersion;
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1) {
    throw new BackupError('Este arquivo não é um backup do Lido.');
  }
  if (version > BACKUP_FORMAT_VERSION) {
    throw new BackupError(
      'Este backup foi feito por uma versão mais nova do Lido. Atualize o app e tente de novo.',
    );
  }
  if (typeof data.exportedAt !== 'string' || Number.isNaN(Date.parse(data.exportedAt))) {
    throw new BackupError('O arquivo de backup está incompleto.');
  }
  if (!isObject(data.tables)) {
    throw new BackupError('O arquivo de backup está incompleto.');
  }

  const tables = {} as Backup['tables'];
  for (const name of TABLE_NAMES) {
    // Os locais criados pela pessoa existem desde a versão 3.
    const rows = name === 'locations' && version < 3 ? [] : data.tables[name];
    if (!Array.isArray(rows)) throw new BackupError('O arquivo de backup está incompleto.');
    const { columns, label } = TABLES[name];
    tables[name] = rows.map((row, index) => {
      const current = name === 'goals' && version === 1 ? upgradeGoal(row) : row;
      const checked = checkRow(current, columns);
      if (!checked) {
        throw new BackupError(
          `O arquivo de backup está corrompido (${label} ${index + 1} com dados inválidos).`,
        );
      }
      return checked;
    });
  }
  return { app: BACKUP_APP, formatVersion: version, exportedAt: data.exportedAt, tables };
}

/** Até a versão 1, a meta era sempre de um ano (`year`), sem período. */
function upgradeGoal(row: unknown): unknown {
  if (!isObject(row) || !Number.isInteger(row.year)) return row;
  return { ...row, ...yearPeriod(row.year as number) };
}

/** Devolve só as colunas conhecidas, ou null se alguma não tiver o tipo esperado. */
function checkRow(row: unknown, columns: Record<string, Column>): Row | null {
  if (!isObject(row)) return null;
  const out: Row = {};
  for (const [key, column] of Object.entries(columns)) {
    const value = row[key] ?? null;
    if (value === null) {
      if (!column.nullable) return null;
    } else if (!matches(value, column)) {
      return null;
    }
    out[key] = value;
  }
  return out;
}

function matches(value: unknown, column: Column) {
  switch (column.kind) {
    case 'int':
      return typeof value === 'number' && Number.isInteger(value);
    case 'text':
      return typeof value === 'string';
    case 'strings':
      return Array.isArray(value) && value.every((v) => typeof v === 'string');
    case 'enum':
      return typeof value === 'string' && column.values.includes(value);
  }
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Linhas por INSERT, para ficar longe do limite de parâmetros do SQLite. */
const CHUNK = 200;

/**
 * Apaga todos os dados do celular e grava os do backup, numa transação só: se
 * algo falhar no meio, nada muda.
 */
export function restoreBackup(db: Database, backup: Backup) {
  try {
    db.transaction((tx) => {
      deleteAllRows(tx);
      for (const name of TABLE_NAMES) {
        const rows = backup.tables[name];
        for (let i = 0; i < rows.length; i += CHUNK) {
          // As linhas já foram conferidas coluna a coluna em parseBackup.
          tx.insert(TABLES[name].table)
            .values(rows.slice(i, i + CHUNK) as never)
            .run();
        }
      }
    });
  } catch (error) {
    if (error instanceof BackupError) throw error;
    // Ids repetidos ou ligações quebradas (sessão de uma leitura que não existe).
    throw new BackupError(
      'O arquivo de backup está corrompido e não foi restaurado. Seus dados continuam como estavam.',
    );
  }
}
