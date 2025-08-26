import { Redis } from 'ioredis';

const globalForRedis = globalThis as unknown as {
  redis: Redis | undefined;
};

export const redis = globalForRedis.redis || new Redis(process.env.REDIS_URL!);

if (process.env.NODE_ENV !== 'production') {
  globalForRedis.redis = redis;
}

export async function cacheFile(fileId: string, buffer: Buffer): Promise<void> {
  await redis.set(`file:${fileId}`, buffer.toString('base64'), 'EX', 3600); // Cache for 1 hour
}

export async function getCachedFile(fileId: string): Promise<Buffer | null> {
  const cached = await redis.get(`file:${fileId}`);
  if (cached) {
    return Buffer.from(cached, 'base64');
  }
  return null;
}
