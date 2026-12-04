import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getStoresData, getQueueData } from '../_lib/cache.js';
import { setCorsHeaders } from '../_lib/cors.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setCorsHeaders(req, res, 'GET, OPTIONS');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }
  if (req.method !== 'GET') {
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  const storeId = req.query.id as string;
  if (!storeId || !/^\d+$/.test(storeId) || Number(storeId) < 1) {
    return res.status(400).json({ success: false, error: '缺少或無效的門市 ID' });
  }

  try {
    const force = req.query.force === 'true';
    const storesResult = await getStoresData(force);
    const store = (storesResult.data as Array<{ id?: number | string }>).find(
      (s) => String(s.id) === String(storeId),
    );
    if (!store) {
      return res.status(404).json({ success: false, error: '找不到該門市' });
    }
    const queueResult = await getQueueData(storeId, force);

    return res.json({
      success: true,
      store,
      queue: queueResult.data,
      timestamp: queueResult.timestamp,
    });
  } catch {
    return res.status(502).json({ success: false, error: '伺服器錯誤' });
  }
}
