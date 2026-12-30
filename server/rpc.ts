import type { SQLiteDatabase } from 'expo-sqlite';

import * as catalog from '../src/services/catalog.impl';
import * as inventory from '../src/services/inventory.impl';
import * as migrations from '../src/db/migrations.impl';
import * as repository from '../src/db/repository.impl';
import * as reports from '../src/db/reports.impl';
import * as sales from '../src/services/sales.impl';
import * as settings from '../src/services/settings.impl';
import * as sqlRunner from '../src/db/sqlRunner.impl';
import * as users from '../src/services/users.impl';
import { setLanguage, isLanguage } from '../src/i18n/core';
import { AppError, assertCan, can, PermissionError, type SessionUser } from '../src/services/permissions';
import { ValidationError } from '../src/services/validate';
import { issueToken, verifyToken } from './auth';
import { openLibsql } from './libsqlDb';
import manifest from './manifest.json';

type Fn = (db: SQLiteDatabase, ...args: unknown[]) => Promise<unknown>;
const MODULES: Record<string, Record<string, unknown>> = { catalog, inventory, migrations, repository, reports, sales, settings, sqlRunner, users };

/** Functions anyone may call before signing in. */
const PUBLIC = new Set(['users.login', 'users.hasAccounts', 'users.createFirstAdministrator']);
/** Whole modules that only administrators may use (the SQL console and database maintenance). */
const ADMIN_ONLY = new Set(['sqlRunner', 'migrations']);

/** Read queries take no actor, so who may see whose records is decided here. Returns the arguments to use. */
function scopeRead(key: string, args: unknown[], actor: SessionUser): unknown[] {
  if (key === 'repository.listUsers') assertCan(actor, 'users.manage');
  if (can(actor, 'orders.viewAll')) return args;
  if (key === 'repository.listOrders') return [{ ...(args[0] as object | undefined), userId: actor.user_id }];
  if (key === 'repository.getDashboard') return [actor.user_id];
  return args;
}

export type RpcRequest = { module?: string; fn?: string; args?: unknown[]; lang?: string };
export type RpcResponse = { status: number; body: unknown };

let ready: Promise<void> | null = null;

/** Creates or upgrades the schema once per server instance. Sample data only when DEMO_MODE=1. */
function ensureReady(db: SQLiteDatabase) {
  ready ??= migrations.migrate(db, { seed: process.env.DEMO_MODE === '1', wal: false }).then(() => undefined);
  ready.catch(() => (ready = null)); // try again on the next request
  return ready;
}

const fail = (status: number, message: string, kind: 'validation' | 'permission' | 'app' | 'other' = 'app', fields?: Record<string, string>): RpcResponse => ({
  status,
  body: { ok: false, error: { message, kind, fields } },
});

export async function handleRpc(
  request: RpcRequest,
  authorization: string | undefined,
  db: SQLiteDatabase = openLibsql()
): Promise<RpcResponse> {
  const { module, fn, args = [], lang } = request;
  const key = `${module}.${fn}`;
  const entry = (manifest as Record<string, { name: string; actor: boolean }[]>)[module ?? '']?.find((f) => f.name === fn);
  const impl = entry && (MODULES[module!]?.[fn!] as Fn | undefined);
  if (!entry || !impl || !Array.isArray(args)) return fail(404, 'Unknown operation.');
  if (isLanguage(lang)) setLanguage(lang);

  try {
    await ensureReady(db);

    let actor: SessionUser | null = null;
    let callArgs = args;
    if (!PUBLIC.has(key)) {
      const userId = verifyToken(authorization);
      const row =
        userId === null
          ? null
          : await db.getFirstAsync<SessionUser & { is_active: number }>('SELECT user_id, full_name, username, role, is_active FROM users WHERE user_id = ?', userId);
      if (!row || !row.is_active) return fail(401, 'Your session has expired. Sign in again.');
      actor = { user_id: row.user_id, full_name: row.full_name, username: row.username, role: row.role };
      if (ADMIN_ONLY.has(module!) && actor.role !== 'ADMIN') return fail(403, 'Administrators only.', 'permission');
      callArgs = scopeRead(key, args, actor);
    }

    const result = await impl(db, ...(entry.actor ? [actor, ...callArgs] : callArgs));

    if (key === 'repository.getOrderDetail' && actor && !can(actor, 'orders.viewAll')) {
      const detail = result as Awaited<ReturnType<typeof repository.getOrderDetail>>;
      if (detail && detail.order.user_id !== actor.user_id) return fail(403, new PermissionError('orders.viewAll').message, 'permission');
    }

    if (key === 'users.login') {
      const user = result as SessionUser;
      return { status: 200, body: { ok: true, result: user, token: issueToken(user.user_id) } };
    }
    return { status: 200, body: { ok: true, result: result === undefined ? null : result } };
  } catch (error) {
    if (error instanceof ValidationError) return fail(400, error.message, 'validation', error.fields);
    if (error instanceof PermissionError) return fail(403, error.message, 'permission');
    if (error instanceof AppError) return fail(400, error.message, 'app');
    const message = error instanceof Error ? error.message : String(error);
    // Constraint and trigger messages from the database are meant for the user (the app translates them).
    const fromDatabase = /constraint failed|SQLITE_CONSTRAINT|RAISE|At least one|cannot be|must |only /i.test(message);
    if (!fromDatabase) console.error(key, error);
    return fail(fromDatabase ? 400 : 500, fromDatabase ? message : 'Server error. Please try again.', 'other');
  }
}
