import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getStoresData } from './_lib/cache.js';
import { setCorsHeaders } from './_lib/cors.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setCorsHeaders(req, res, 'GET, OPTIONS');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }
  if (req.method !== 'GET') {
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  try {
    const force = req.query.force === 'true';
    const result = await getStoresData(force);
    return res.json({
      success: true,
      count: result.data.length,
      cached: result.cached,
      stale: result.stale || false,
      timestamp: result.timestamp,
      stores: result.data,
    });
  } catch {
    return res.status(502).json({
      success: false,
      error: '無法連線至壽司郎伺服器，請稍後再試。',
    });
  }
}
