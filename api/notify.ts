import type { VercelRequest, VercelResponse } from '@vercel/node';
import { timingSafeEqual } from 'crypto';
import { kvGet, kvSet, kvDel, kvSMembers, kvSRem } from './_lib/kv.js';
import { sendPushNotification, type PushSubscription } from './_lib/push.js';
import { calculateTicketPosition, getNotificationTier, type NotificationTier } from './_lib/notify-logic.js';
import { getQueueData } from './_lib/cache.js';
import { setCorsHeaders } from './_lib/cors.js';

interface StoredNotification {
  subscription: PushSubscription;
  storeId: number;
  ticketNumber: number;
  createdAt: number;
  expiresAt: number;
  lastNotifiedTier?: NotificationTier['tier'];
}

const TIER_RANK: Record<NotificationTier['tier'], number> = {
  none: 0,
  close: 1,
  almost: 2,
  called: 3,
};

function isAuthorized(authHeader: string | undefined): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret || !authHeader) return false;
  const expected = `Bearer ${secret}`;
  const a = Buffer.from(authHeader);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setCorsHeaders(req, res, 'GET, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'GET') return res.status(405).json({ success: false, error: 'Method not allowed' });

  if (!isAuthorized(req.headers.authorization)) {
    return res.status(401).json({ success: false, error: 'Unauthorized' });
  }

  const results = { checked: 0, notified: 0, pruned: 0, errors: 0 };

  try {
    const storeIdStrings = await kvSMembers('notification:stores');

    for (const storeIdStr of storeIdStrings) {
      const storeId = Number(storeIdStr);
      const storeKey = `notification:store-subs:${storeIdStr}`;
      const subIds = await kvSMembers(storeKey);

      if (subIds.length === 0) {
        await kvSRem('notification:stores', storeIdStr);
        continue;
      }

      let queueData;
      try {
        const result = await getQueueData(storeIdStr, true);
        queueData = result.data;
      } catch {
        continue;
      }

      let remainingCount = subIds.length;

      for (const subId of subIds) {
        results.checked++;
        const reg = await kvGet<StoredNotification>(`notification:${subId}`);
        if (!reg) {
          await kvSRem(storeKey, subId);
          remainingCount--;
          results.pruned++;
          continue;
        }
        if (Date.now() > reg.expiresAt) {
          await kvDel(`notification:${subId}`);
          await kvSRem(storeKey, subId);
          remainingCount--;
          results.pruned++;
          continue;
        }

        const position = calculateTicketPosition(reg.ticketNumber, queueData);
        const tier = getNotificationTier(position);
        const prevRank = TIER_RANK[reg.lastNotifiedTier ?? 'none'];
        const nextRank = TIER_RANK[tier.tier];

        if (tier.shouldNotify && nextRank > prevRank) {
          try {
            await sendPushNotification(reg.subscription, {
              title: '壽司郎排隊通知',
              body: tier.message,
              storeId,
            });
            results.notified++;

            if (tier.tier === 'called') {
              await kvDel(`notification:${subId}`);
              await kvSRem(storeKey, subId);
              remainingCount--;
              results.pruned++;
              continue;
            }

            const remainingTtlSeconds = Math.max(60, Math.ceil((reg.expiresAt - Date.now()) / 1000));
            await kvSet(`notification:${subId}`, { ...reg, lastNotifiedTier: tier.tier }, remainingTtlSeconds);
          } catch (err: unknown) {
            if (err instanceof Error && err.message === 'SUBSCRIPTION_EXPIRED') {
              await kvDel(`notification:${subId}`);
              await kvSRem(storeKey, subId);
              remainingCount--;
              results.pruned++;
              continue;
            }
            results.errors++;
          }
        } else if (tier.tier === 'called') {
          await kvDel(`notification:${subId}`);
          await kvSRem(storeKey, subId);
          remainingCount--;
          results.pruned++;
        }
      }

      if (remainingCount <= 0) {
        await kvDel(storeKey);
        await kvSRem('notification:stores', storeIdStr);
      }
    }

    return res.json({ success: true, ...results });
  } catch (err: unknown) {
    console.error('[Notify Error]', err instanceof Error ? err.message : err);
    return res.status(500).json({ success: false, error: '推播檢查失敗' });
  }
}
