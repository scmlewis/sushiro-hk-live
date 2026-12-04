import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getQueueData } from './_lib/cache.js';
import { setCorsHeaders } from './_lib/cors.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setCorsHeaders(req, res, 'GET, OPTIONS');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }
  if (req.method !== 'GET') {
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  const storeId = req.query.storeid as string;
  if (!storeId || !/^\d+$/.test(storeId) || Number(storeId) < 1) {
    return res.status(400).json({ success: false, error: '缺少或無效的 storeid 參數' });
  }

  try {
    const force = req.query.force === 'true';
    const result = await getQueueData(storeId, force);
    return res.json({
      success: true,
      storeId,
      cached: result.cached,
      stale: result.stale || false,
      timestamp: result.timestamp,
      queue: result.data,
    });
  } catch {
    return res.status(502).json({
      success: false,
      error: '無法取得該門市籌號資訊',
    });
  }
}
