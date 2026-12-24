import Redis from 'ioredis';
import { getEnv } from './env';
import { isDatabaseConfigured, prisma } from './prisma';

let redisClient: Redis | null = null;

function getRedisClient(): Redis | null {
  const url = getEnv('REDIS_URL');
  if (!url) return null;
  if (!redisClient) {
    redisClient = new Redis(url, {
      maxRetriesPerRequest: 1,
      lazyConnect: true,
    });
  }
  return redisClient;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

/**
 * Distributed rate limiter using Redis when REDIS_URL is configured,
 * falling back to MySQL RateLimitBucket table when Redis is unset.
 */
export async function checkRateLimit(params: {
  key: string;
  limit: number;
  windowSeconds: number;
}): Promise<RateLimitResult> {
  const now = new Date();
  const safeKey = `rl:${params.key}`.slice(0, 190);
  const redis = getRedisClient();

  if (redis) {
    try {
      const count = await redis.incr(safeKey);
      if (count === 1) {
        await redis.expire(safeKey, params.windowSeconds);
      }
      const ttl = await redis.ttl(safeKey);
      return {
        allowed: count <= params.limit,
        remaining: Math.max(0, params.limit - count),
        retryAfterSeconds: ttl > 0 ? ttl : params.windowSeconds,
      };
    } catch (err) {
      console.error('[rate-limit] redis unavailable, using database fallback', err instanceof Error ? err.message : '');
    }
  }

  if (!isDatabaseConfigured()) {
    return { allowed: true, remaining: params.limit, retryAfterSeconds: 0 };
  }

  const expiresAt = new Date(now.getTime() + params.windowSeconds * 1000);
  const existing = await prisma.rateLimitBucket.findUnique({ where: { bucketKey: safeKey } });

  if (!existing || existing.expiresAt.getTime() <= now.getTime()) {
    await prisma.rateLimitBucket.upsert({
      where: { bucketKey: safeKey },
      create: { bucketKey: safeKey, hits: 1, windowStart: now, expiresAt },
      update: { hits: 1, windowStart: now, expiresAt },
    });
    return { allowed: true, remaining: Math.max(0, params.limit - 1), retryAfterSeconds: params.windowSeconds };
  }

  const updated = await prisma.rateLimitBucket.update({
    where: { bucketKey: safeKey },
    data: { hits: { increment: 1 } },
  });

  const retryAfter = Math.max(1, Math.ceil((existing.expiresAt.getTime() - now.getTime()) / 1000));
  return {
    allowed: updated.hits <= params.limit,
    remaining: Math.max(0, params.limit - updated.hits),
    retryAfterSeconds: retryAfter,
  };
}
