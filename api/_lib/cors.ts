import type { VercelRequest, VercelResponse } from '@vercel/node';

const DEFAULT_ORIGIN = 'https://sushiro-hk-live.vercel.app';

export function setCorsHeaders(
  req: VercelRequest,
  res: VercelResponse,
  methods = 'GET, OPTIONS',
  headers = 'Origin, X-Requested-With, Content-Type, Accept',
): void {
  const origin = req.headers.origin;
  const isAllowed =
    origin === DEFAULT_ORIGIN ||
    (typeof origin === 'string' && /^https?:\/\/localhost(:\d+)?$/.test(origin)) ||
    (typeof origin === 'string' && /^https:\/\/sushiro-hk-live-[a-z0-9-]+\.vercel\.app$/.test(origin));

  res.setHeader('Access-Control-Allow-Origin', isAllowed && origin ? origin : DEFAULT_ORIGIN);
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Methods', methods);
  res.setHeader('Access-Control-Allow-Headers', headers);
}
