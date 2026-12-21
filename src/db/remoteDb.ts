import type { SQLiteDatabase } from 'expo-sqlite';

/**
 * The UI passes a "database" to every service call, as it did with local SQLite. Now the data lives
 * on the server, so this is only a placeholder: the service stubs ignore it and call the API.
 */
const placeholder = new Proxy(
  {},
  {
    get(_target, name) {
      throw new Error(`The database is on the server; ${String(name)}() cannot run on the device.`);
    },
  }
) as SQLiteDatabase;

export function useSQLiteContext(): SQLiteDatabase {
  return placeholder;
}
