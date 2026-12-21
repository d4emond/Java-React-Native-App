import { createClient, type Client, type InValue, type ResultSet, type Transaction } from '@libsql/client';
import type { SQLiteDatabase } from 'expo-sqlite';

import { splitStatements } from '../src/db/sqlRunner.impl';

/**
 * The part of expo-sqlite's async API that the services use, on top of libSQL (SQLite in the cloud
 * via Turso, or a local file for development). Services run against this on the server unchanged.
 */

let shared: Client | null = null;

export function sharedClient(): Client {
  if (shared) return shared;
  const url = process.env.TURSO_DATABASE_URL || (process.env.VERCEL ? '' : 'file:./data/pharmacare.db');
  if (!url) throw new Error('TURSO_DATABASE_URL is not set. Add the database URL and token to the Vercel project environment.');
  shared = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN, intMode: 'number' });
  return shared;
}

const toArgs = (args: unknown[]): InValue[] => {
  const list = args.length === 1 && Array.isArray(args[0]) ? (args[0] as unknown[]) : args;
  return list.map((v) => (v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : (v as InValue)));
};

const toObjects = (rs: ResultSet) =>
  rs.rows.map((row) => Object.fromEntries(rs.columns.map((c, i) => [c, row[i]])));

export function openLibsql(client: Client = sharedClient()): SQLiteDatabase {
  let tx: Transaction | null = null;
  const exec = () => tx ?? client;
  // Hosted libSQL refuses PRAGMA user_version, so the schema version lives in a table instead.
  const META = 'CREATE TABLE IF NOT EXISTS _schema_meta (key TEXT PRIMARY KEY, value INTEGER NOT NULL)';
  const run = async (sql: string, args: unknown[] = []): Promise<ResultSet> => {
    const write = /^\s*PRAGMA\s+user_version\s*=\s*(\d+)\s*;?\s*$/i.exec(sql);
    if (write) {
      await exec().execute(META);
      return exec().execute({ sql: "INSERT OR REPLACE INTO _schema_meta (key, value) VALUES ('user_version', ?)", args: [Number(write[1])] });
    }
    if (/^\s*PRAGMA\s+user_version\s*;?\s*$/i.test(sql)) {
      await exec().execute(META);
      return exec().execute("SELECT COALESCE((SELECT value FROM _schema_meta WHERE key = 'user_version'), 0) AS user_version");
    }
    return exec().execute({ sql, args: toArgs(args) });
  };

  const adapter = {
    async execAsync(sql: string) {
      for (const statement of splitStatements(sql)) {
        try {
          await run(statement);
        } catch (error) {
          // Connection tuning (WAL, cache sizes...) is the hosted database's business, not an error.
          if (/^\s*PRAGMA\s+(journal_mode|synchronous|busy_timeout|temp_store|foreign_keys|optimize)\b/i.test(statement)) continue;
          throw error;
        }
      }
    },
    async runAsync(sql: string, ...args: unknown[]) {
      const rs = await run(sql, args);
      return { lastInsertRowId: Number(rs.lastInsertRowid ?? 0), changes: rs.rowsAffected };
    },
    async getFirstAsync(sql: string, ...args: unknown[]) {
      return toObjects(await run(sql, args))[0] ?? null;
    },
    async getAllAsync(sql: string, ...args: unknown[]) {
      return toObjects(await run(sql, args));
    },
    async withTransactionAsync(task: () => Promise<void>) {
      if (tx) return task(); // already inside one
      const t = await client.transaction('write');
      tx = t;
      try {
        await task();
        await t.commit();
      } catch (error) {
        await t.rollback().catch(() => undefined);
        throw error;
      } finally {
        tx = null;
        t.close();
      }
    },
    /** Used by the SQL console: raw (array) rows keep duplicate column names. */
    async prepareAsync(sql: string) {
      let last: ResultSet | null = null;
      return {
        async executeForRawResultAsync(...args: unknown[]) {
          const rs = (last = await run(sql, args));
          return {
            changes: rs.rowsAffected,
            lastInsertRowId: Number(rs.lastInsertRowid ?? 0),
            getAllAsync: async () => rs.rows.map((row) => Array.from(row as ArrayLike<unknown>)),
          };
        },
        async getColumnNamesAsync() {
          return last?.columns ?? [];
        },
        async finalizeAsync() {},
      };
    },
  };
  return adapter as unknown as SQLiteDatabase;
}
