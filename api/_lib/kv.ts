import { Redis } from '@upstash/redis';

let redisClient: Redis | null = null;

function getRedis(): Redis {
  if (redisClient) return redisClient;
  const url = process.env.KV_REST_API_URL;
  const token = process.env.KV_REST_API_TOKEN;
  if (!url || !token) {
    throw new Error('KV_REST_API_URL and KV_REST_API_TOKEN must be configured');
  }
  redisClient = new Redis({ url, token });
  return redisClient;
}

export async function kvGet<T>(key: string): Promise<T | null> {
  return getRedis().get<T>(key);
}

export async function kvSet(key: string, value: unknown, ttlSeconds?: number): Promise<void> {
  if (ttlSeconds && ttlSeconds > 0) {
    await getRedis().set(key, value, { ex: ttlSeconds });
  } else {
    await getRedis().set(key, value);
  }
}

export async function kvDel(key: string): Promise<void> {
  await getRedis().del(key);
}

export async function kvSAdd(key: string, member: string | number): Promise<void> {
  await getRedis().sadd(key, String(member));
}

export async function kvSRem(key: string, member: string | number): Promise<void> {
  await getRedis().srem(key, String(member));
}

export async function kvSMembers(key: string): Promise<string[]> {
  return getRedis().smembers<string[]>(key);
}
