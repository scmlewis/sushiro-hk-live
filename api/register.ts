import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createHash } from 'crypto';
import { kvSet, kvDel, kvSAdd, kvSRem } from './_lib/kv.js';
import { setCorsHeaders } from './_lib/cors.js';

interface RegistrationRequest {
  subscription: {
    endpoint: string;
    keys: { p256dh: string; auth: string };
  };
  storeId: number;
  ticketNumber: number;
}

interface UnregisterRequest {
  registrationId?: string;
  storeId: number;
}

const rateLimitMap = new Map<string, number[]>();
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX = 5;
const MAX_RATE_LIMIT_IPS = 1000;
const TTL_MS = 4 * 60 * 60 * 1000;
const TTL_SECONDS = 4 * 60 * 60;

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  if (rateLimitMap.size >= MAX_RATE_LIMIT_IPS) {
    for (const [key, times] of rateLimitMap.entries()) {
      const active = times.filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
      if (active.length === 0) {
        rateLimitMap.delete(key);
      } else {
        rateLimitMap.set(key, active);
      }
    }
  }

  const timestamps = rateLimitMap.get(ip) || [];
  const recent = timestamps.filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
  if (recent.length >= RATE_LIMIT_MAX) {
    rateLimitMap.set(ip, recent);
    return true;
  }
  recent.push(now);
  rateLimitMap.set(ip, recent);
  return false;
}

function generateSubscriptionId(endpoint: string, storeId: number): string {
  return createHash('sha256').update(`${storeId}:${endpoint}`).digest('hex').slice(0, 16);
}

function isValidSubscription(sub: RegistrationRequest['subscription'] | undefined): boolean {
  if (!sub || typeof sub.endpoint !== 'string' || !sub.endpoint.startsWith('https://')) {
    return false;
  }
  if (!sub.keys || typeof sub.keys.p256dh !== 'string' || !sub.keys.p256dh) {
    return false;
  }
  if (typeof sub.keys.auth !== 'string' || !sub.keys.auth) {
    return false;
  }
  return true;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setCorsHeaders(req, res, 'POST, DELETE, OPTIONS', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const clientIp = (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || 'unknown';
  if (isRateLimited(clientIp)) {
    return res.status(429).json({ success: false, error: '請求過多，請稍後再試' });
  }

  if (req.method === 'DELETE') {
    const body = req.body as UnregisterRequest;
    if (
      !body?.registrationId ||
      typeof body.registrationId !== 'string' ||
      !/^[a-f0-9]{16}$/.test(body.registrationId) ||
      !Number.isInteger(body.storeId) ||
      body.storeId < 1
    ) {
      return res.status(400).json({ success: false, error: '無效的取消註冊參數' });
    }

    try {
      await kvDel(`notification:${body.registrationId}`);
      await kvSRem(`notification:store-subs:${body.storeId}`, body.registrationId);
      return res.json({ success: true });
    } catch (err: unknown) {
      console.error('[Unregister Error]', err instanceof Error ? err.message : err);
      return res.status(500).json({ success: false, error: '取消註冊失敗，請稍後再試' });
    }
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  const body = req.body as RegistrationRequest;

  if (!isValidSubscription(body?.subscription)) {
    return res.status(400).json({
      success: false,
      error: '無效的推播訂閱資料',
    });
  }

  if (
    !Number.isInteger(body.storeId) ||
    body.storeId < 1 ||
    !Number.isInteger(body.ticketNumber) ||
    body.ticketNumber < 1 ||
    body.ticketNumber > 9999
  ) {
    return res.status(400).json({
      success: false,
      error: 'storeId 和 ticketNumber 必須為有效正整數',
    });
  }

  try {
    const subId = generateSubscriptionId(body.subscription.endpoint, body.storeId);
    const now = Date.now();

    const registration = {
      subscription: body.subscription,
      storeId: body.storeId,
      ticketNumber: body.ticketNumber,
      createdAt: now,
      expiresAt: now + TTL_MS,
      lastNotifiedTier: 'none' as const,
    };

    await kvSet(`notification:${subId}`, registration, TTL_SECONDS);
    await kvSAdd(`notification:store-subs:${body.storeId}`, subId);
    await kvSAdd('notification:stores', body.storeId);

    return res.json({
      success: true,
      registrationId: subId,
    });
  } catch (err: unknown) {
    console.error('[Register Error]', err instanceof Error ? err.message : err);
    return res.status(500).json({
      success: false,
      error: '註冊失敗，請稍後再試',
    });
  }
}
