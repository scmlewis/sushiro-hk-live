interface CacheEntry<T> {
  data: T;
  timestamp: number;
}

const storesCache: { current: CacheEntry<unknown[]> | null } = { current: null };
const queuesCache = new Map<string, CacheEntry<NormalizedQueue>>();

export interface NormalizedQueue {
  storeQueue: string[];
  boothQueue: string[];
  counterQueue: string[];
  mixedQueue: string[];
  reservationQueue: string[];
  storeCounterQueue: string[];
  storeBoothQueue: string[];
  reservationCounterQueue: string[];
  reservationBoothQueue: string[];
  separateQueue: number;
}

// Cache TTLs and fetch timeout (ms)
const STORES_CACHE_TTL = 30_000;
const QUEUE_CACHE_TTL = 15_000;
const FETCH_TIMEOUT_MS = 8_000;
const MAX_QUEUE_CACHE_ENTRIES = 100;

export async function fetchWithTimeout(url: string, options: RequestInit = {}): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148',
        'Accept': 'application/json, text/plain, */*',
        'Accept-Language': 'zh-HK,zh;q=0.9,en-US;q=0.8,en;q=0.7',
        ...options.headers,
      },
    });
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function getStoresData(forceFresh = false) {
  const now = Date.now();
  if (!forceFresh && storesCache.current && now - storesCache.current.timestamp < STORES_CACHE_TTL) {
    return { data: storesCache.current.data, cached: true, timestamp: storesCache.current.timestamp };
  }

  const upstreamUrl = 'https://sushipass.sushiro.com.hk/api/2.0/info/storelist?latitude=22&longitude=114&numresults=100&region=HK';
  try {
    const res = await fetchWithTimeout(upstreamUrl);
    if (!res.ok) throw new Error(`Upstream HTTP ${res.status}`);
    const rawData = await res.json();
    const list: unknown[] = Array.isArray(rawData) ? rawData : (rawData.stores || rawData.data || []);
    storesCache.current = { data: list, timestamp: now };
    return { data: list, cached: false, timestamp: now };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('[Stores Fetch Error]', message);
    if (storesCache.current) {
      return {
        data: storesCache.current.data,
        cached: true,
        stale: true,
        timestamp: storesCache.current.timestamp,
        error: 'Upstream connection failed, returning cached data',
      };
    }
    throw err;
  }
}

export async function getQueueData(storeId: string, forceFresh = false) {
  const now = Date.now();
  const cached = queuesCache.get(storeId);
  if (!forceFresh && cached && now - cached.timestamp < QUEUE_CACHE_TTL) {
    return { data: cached.data, cached: true, timestamp: cached.timestamp };
  }

  const upstreamUrl = `https://sushipass.sushiro.com.hk/api/2.0/remote/groupqueues?region=HK&storeid=${encodeURIComponent(storeId)}`;
  try {
    const res = await fetchWithTimeout(upstreamUrl);
    if (!res.ok) throw new Error(`Upstream HTTP ${res.status}`);
    const rawData = await res.json();
    const normalizedQueue: NormalizedQueue = {
      storeQueue: Array.isArray(rawData?.storeQueue) ? rawData.storeQueue : [],
      boothQueue: Array.isArray(rawData?.boothQueue) ? rawData.boothQueue : [],
      counterQueue: Array.isArray(rawData?.counterQueue) ? rawData.counterQueue : [],
      mixedQueue: Array.isArray(rawData?.mixedQueue) ? rawData.mixedQueue : [],
      reservationQueue: Array.isArray(rawData?.reservationQueue) ? rawData.reservationQueue : [],
      storeCounterQueue: Array.isArray(rawData?.storeCounterQueue) ? rawData.storeCounterQueue : [],
      storeBoothQueue: Array.isArray(rawData?.storeBoothQueue) ? rawData.storeBoothQueue : [],
      reservationCounterQueue: Array.isArray(rawData?.reservationCounterQueue) ? rawData.reservationCounterQueue : [],
      reservationBoothQueue: Array.isArray(rawData?.reservationBoothQueue) ? rawData.reservationBoothQueue : [],
      separateQueue: typeof rawData?.separateQueue === 'number' ? rawData.separateQueue : 0,
    };

    if (!queuesCache.has(storeId) && queuesCache.size >= MAX_QUEUE_CACHE_ENTRIES) {
      const oldestKey = queuesCache.keys().next().value;
      if (oldestKey !== undefined) queuesCache.delete(oldestKey);
    }
    queuesCache.set(storeId, { data: normalizedQueue, timestamp: now });
    return { data: normalizedQueue, cached: false, timestamp: now };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(`[Queue Fetch Error storeId=${storeId}]`, message);
    if (cached) {
      return {
        data: cached.data,
        cached: true,
        stale: true,
        timestamp: cached.timestamp,
        error: 'Upstream connection failed, returning cached queue',
      };
    }
    throw err;
  }
}
