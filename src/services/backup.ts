import type { SQLiteDatabase } from 'expo-sqlite';

import { t } from '../i18n/core';
import { AppError, type SessionUser } from './permissions';

// All devices share one cloud database. Backups and point-in-time restore are handled by the
// database provider (Turso), not by the app.

export const backupSupported = false;

export type BackupInfo = { created_at: string; orders: number; schema_version: number };

export async function backupInfo(): Promise<BackupInfo | null> {
  return null;
}

export async function createBackup(_db: SQLiteDatabase, _actor: SessionUser): Promise<string> {
  throw new AppError(t('backup.unsupported'));
}

export async function restoreBackup(_db: SQLiteDatabase, _actor: SessionUser): Promise<void> {
  throw new AppError(t('backup.unsupported'));
}
