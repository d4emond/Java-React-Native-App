import type { VercelRequest, VercelResponse } from '@vercel/node';

import { handleRpc } from '../server/rpc';

// One endpoint serves every device: POST /api/rpc { module, fn, args, lang }.
export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'no-store');
  // Native apps call this from another origin.
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'content-type, authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: { message: 'POST only', kind: 'other' } });
  try {
    const { status, body } = await handleRpc(req.body ?? {}, req.headers.authorization);
    res.status(status).json(body);
  } catch (error) {
    console.error(error);
    res.status(500).json({ ok: false, error: { message: error instanceof Error ? error.message : 'Server error', kind: 'other' } });
  }
}
