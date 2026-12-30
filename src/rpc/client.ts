import { getLanguage } from '../i18n/core';
import { disableSerialization } from '../db/transaction';
import { AppError, PermissionError } from '../services/permissions';
import { ValidationError } from '../services/validate';

// The device talks to the shared database through one endpoint: POST {API}/api/rpc.
// On the web build the API is on the same origin; native builds set EXPO_PUBLIC_API_URL.

// Reads can run in parallel now: the server owns the transactions.
disableSerialization();

const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? '').replace(/\/$/, '');

let token: string | null = null;
export function clearSession() {
  token = null;
}

let onSessionExpired = () => {};
/** Called when the server no longer accepts the token (expired, or the account was deactivated). */
export function setSessionExpiredHandler(handler: () => void) {
  onSessionExpired = handler;
}

type Wire = { ok: true; result: unknown; token?: string } | { ok: false; error: { message: string; kind: 'validation' | 'permission' | 'app' | 'other'; fields?: Record<string, string> } };

async function post(module: string, fn: string, args: unknown[]): Promise<unknown> {
  const sentToken = token;
  let response: Response;
  try {
    response = await fetch(`${API_URL}/api/rpc`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...(sentToken ? { authorization: `Bearer ${sentToken}` } : {}) },
      body: JSON.stringify({ module, fn, args, lang: getLanguage() }),
    });
  } catch {
    throw new AppError('Cannot reach the server. Check your internet connection and try again.');
  }
  let body: Wire;
  try {
    body = (await response.json()) as Wire;
  } catch {
    throw new AppError(`Server error (${response.status}).`);
  }
  if (!body.ok) {
    const { message, kind, fields } = body.error;
    // A late reply to an old token must not end a newer session.
    if (response.status === 401 && sentToken && sentToken === token) {
      token = null;
      onSessionExpired();
    }
    if (kind === 'validation' && fields) throw new ValidationError(fields);
    if (kind === 'permission') throw Object.assign(new PermissionError('users.manage'), { message });
    if (kind === 'app') throw new AppError(message);
    throw new Error(message);
  }
  if (body.token) token = body.token;
  return body.result;
}

/** Builds the client version of a service function: the database and actor arguments stay on the server. */
export function rpc(module: string, fn: string, hasActor: boolean) {
  return (_db: unknown, ...rest: unknown[]) => post(module, fn, hasActor ? rest.slice(1) : rest);
}
