import { createHmac, timingSafeEqual } from 'node:crypto';

const TOKEN_HOURS = 12;

function secret() {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 16) throw new Error('AUTH_SECRET is not set (use a random string of at least 16 characters).');
  return s;
}

const sign = (payload: string) => createHmac('sha256', secret()).update(payload).digest('base64url');

export function issueToken(userId: number): string {
  const payload = Buffer.from(JSON.stringify({ u: userId, exp: Date.now() + TOKEN_HOURS * 3_600_000 })).toString('base64url');
  return `${payload}.${sign(payload)}`;
}

/** Returns the user id, or null if the token is missing, forged or expired. */
export function verifyToken(header: string | undefined): number | null {
  const token = header?.startsWith('Bearer ') ? header.slice(7) : null;
  const [payload, signature] = token?.split('.') ?? [];
  if (!payload || !signature) return null;
  const expected = sign(payload);
  if (expected.length !== signature.length || !timingSafeEqual(Buffer.from(expected), Buffer.from(signature))) return null;
  try {
    const { u, exp } = JSON.parse(Buffer.from(payload, 'base64url').toString()) as { u: number; exp: number };
    return Number.isInteger(u) && exp > Date.now() ? u : null;
  } catch {
    return null;
  }
}
