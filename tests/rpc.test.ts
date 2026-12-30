// The shared backend: sign-in, tokens, role checks and transactions, against a local libSQL file.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, describe, test } from 'node:test';

import { createClient } from '@libsql/client';

import { setLanguage } from '../src/i18n/core';
import { handleRpc } from '../server/rpc';
import { openLibsql } from '../server/libsqlDb';

process.env.AUTH_SECRET = 'test-secret-test-secret';
setLanguage('en');

const dir = mkdtempSync(join(tmpdir(), 'pharmacare-rpc-'));
const db = openLibsql(createClient({ url: `file:${join(dir, 'test.db').replaceAll('\\', '/')}`, intMode: 'number' }));
after(() => {
  try {
    rmSync(dir, { recursive: true, force: true });
  } catch {}
});

const call = (module: string, fn: string, args: unknown[] = [], token?: string) =>
  handleRpc({ module, fn, args, lang: 'en' }, token ? `Bearer ${token}` : undefined, db);

type Body = { ok: boolean; result?: any; token?: string; error?: { message: string; kind: string } };
const body = (r: { body: unknown }) => r.body as Body;

describe('shared backend', () => {
  let adminToken = '';
  let cashierToken = '';

  test('the first administrator is created once, then sign-in returns a token', async () => {
    assert.equal(body(await call('users', 'hasAccounts')).result, false);
    const made = await call('users', 'createFirstAdministrator', [{ full_name: 'Ana Admin', username: 'ana', password: 'Str0ng-pass!' }]);
    assert.equal(made.status, 200);
    assert.equal(body(await call('users', 'hasAccounts')).result, true);
    const again = await call('users', 'createFirstAdministrator', [{ full_name: 'Eve Evil', username: 'eve', password: 'Str0ng-pass!' }]);
    assert.equal(again.status, 400);
    const bad = await call('users', 'login', ['ana', 'wrong-password']);
    assert.equal(body(bad).ok, false);
    const good = body(await call('users', 'login', ['ana', 'Str0ng-pass!']));
    assert.ok(good.token);
    adminToken = good.token!;
  });

  test('requests without a valid token are refused', async () => {
    assert.equal((await call('repository', 'listMedicines', [{}])).status, 401);
    assert.equal((await call('repository', 'listMedicines', [{}], adminToken + 'x')).status, 401);
    assert.equal((await call('nope', 'nothing')).status, 404);
    assert.equal((await call('catalog', 'insertEmonosCatalog')).status, 404); // internal helpers are not exposed
    assert.equal((await call('users', 'insertUser')).status, 404);
  });

  test('roles are enforced on the server, whatever the client sends', async () => {
    const created = await call('users', 'createUser', [{ full_name: 'Cash Ier', username: 'cashier1', role: 'CASHIER', password: 'Str0ng-pass!' }], adminToken);
    assert.equal(created.status, 200);
    cashierToken = body(await call('users', 'login', ['cashier1', 'Str0ng-pass!'])).token!;
    // A cashier cannot manage staff, even by claiming to be an admin in the arguments.
    const forged = await call('users', 'createUser', [{ user_id: 1, role: 'ADMIN', full_name: 'x', username: 'x', password: 'x' }, { full_name: 'Mal', username: 'mal', role: 'ADMIN', password: 'Str0ng-pass!' }], cashierToken);
    assert.equal(forged.status, 403);
    // The SQL console is for administrators only.
    assert.equal((await call('sqlRunner', 'runScript', ['SELECT 1'], cashierToken)).status, 403);
    const sql = await call('sqlRunner', 'runScript', ['SELECT 1 AS one'], adminToken);
    assert.equal(sql.status, 200);
    assert.deepEqual(body(sql).result.results[0].rows, [[1]]);
    // A cashier cannot open the profit report.
    assert.equal((await call('reports', 'runReport', ['profit', { from: '2020-01-01', to: '2030-01-01' }], cashierToken)).status, 403);
  });

  test('a cashier reads only their own sales and never the staff list', async () => {
    const staff = body(await call('repository', 'listUsers', [], adminToken)).result as { user_id: number; username: string }[];
    const idOf = (name: string) => staff.find((u) => u.username === name)!.user_id;
    for (const name of ['ana', 'cashier1']) {
      await db.runAsync("INSERT INTO orders (order_number, user_id, status) VALUES (?, ?, 'PENDING')", `T-${name}`, idOf(name));
    }
    const orders = async (token: string, filter: object = {}) =>
      body(await call('repository', 'listOrders', [filter], token)).result as { order_id: number; order_number: string }[];
    const all = await orders(adminToken);
    assert.equal(all.length, 2);
    assert.deepEqual((await orders(cashierToken, { userId: idOf('ana') })).map((o) => o.order_number), ['T-cashier1']);

    const orderId = (name: string) => all.find((o) => o.order_number === `T-${name}`)!.order_id;
    assert.equal((await call('repository', 'getOrderDetail', [orderId('ana')], cashierToken)).status, 403);
    assert.equal((await call('repository', 'getOrderDetail', [orderId('cashier1')], cashierToken)).status, 200);

    const dashboard = body(await call('repository', 'getDashboard', [null], cashierToken)).result;
    assert.deepEqual(dashboard.recent.map((o: { order_number: string }) => o.order_number), ['T-cashier1']);
    assert.equal((await call('repository', 'listUsers', [], cashierToken)).status, 403);
  });

  test('table names from the client cannot carry SQL', async () => {
    assert.equal(body(await call('repository', 'databaseCounts', [['users']], cashierToken)).result.users, 2);
    const injected = await call('repository', 'databaseCounts', [['users" WHERE "role" = \'ADMIN\' --']], cashierToken);
    assert.equal(body(injected).ok, false);
  });

  test('a deactivated user loses access immediately', async () => {
    const users = body(await call('repository', 'listUsers', [], adminToken)).result as { user_id: number; username: string }[];
    const id = users.find((u) => u.username === 'cashier1')!.user_id;
    await call('users', 'setUserActive', [id, false], adminToken);
    assert.equal((await call('repository', 'listMedicines', [{}], cashierToken)).status, 401);
  });

  test('the medicine catalog is there and writes are shared between callers', async () => {
    const list = body(await call('repository', 'listMedicines', [{}], adminToken)).result as unknown[];
    assert.ok(list.length >= 24);
    const settings = await call('settings', 'updateSetting', ['pharmacy_name', 'Cloud Pharmacy'], adminToken);
    assert.equal(settings.status, 200);
    assert.equal(body(await call('settings', 'getSettings', [], adminToken)).result.pharmacy_name, 'Cloud Pharmacy');
  });
});
