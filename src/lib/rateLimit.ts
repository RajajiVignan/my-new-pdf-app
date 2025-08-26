import { Redis } from 'ioredis';
import { NextRequest, NextResponse } from 'next/server';

const redis = new Redis(process.env.REDIS_URL!);

interface RateLimitConfig {
  tokensPerInterval: number;  // Number of requests allowed
  interval: number;          // Time window in seconds
  identifier: string;        // Unique identifier (e.g., IP or user ID)
  prefix: string;           // Redis key prefix
}

export async function checkRateLimit({
  tokensPerInterval,
  interval,
  identifier,
  prefix,
}: RateLimitConfig): Promise<{
  success: boolean;
  remaining: number;
  reset: number;
}> {
  const key = `ratelimit:${prefix}:${identifier}`;
  const now = Math.floor(Date.now() / 1000);

  const multi = redis.multi();
  multi.zremrangebyscore(key, 0, now - interval); // Remove expired tokens
  multi.zcard(key);  // Count remaining tokens
  multi.zadd(key, now, `${now}-${Math.random()}`);
  multi.expire(key, interval);

  const [, currentTokens] = await multi.exec() as [any, [null, number]];
  const tokens = currentTokens[1];

  if (tokens > tokensPerInterval) {
    return {
      success: false,
      remaining: 0,
      reset: Math.ceil((now + interval) / 60) * 60,
    };
  }

  return {
    success: true,
    remaining: tokensPerInterval - tokens,
    reset: Math.ceil((now + interval) / 60) * 60,
  };
}

export async function rateLimiter(
  req: NextRequest,
  config: {
    uploadsPerHour?: number;
    requestsPerMinute?: number;
    identifier?: string;
  } = {}
) {
  const identifier = config.identifier || req.ip || 'anonymous';
  const isUpload = req.method === 'POST' && req.url.includes('/api/upload');

  if (isUpload) {
    // Stricter rate limiting for uploads
    const uploadLimit = await checkRateLimit({
      tokensPerInterval: config.uploadsPerHour || 10, // 10 uploads per hour
      interval: 3600,
      identifier,
      prefix: 'upload',
    });

    if (!uploadLimit.success) {
      return NextResponse.json(
        {
          error: 'Upload rate limit exceeded',
          reset: uploadLimit.reset,
        },
        {
          status: 429,
          headers: {
            'X-RateLimit-Limit': String(config.uploadsPerHour || 10),
            'X-RateLimit-Remaining': String(uploadLimit.remaining),
            'X-RateLimit-Reset': String(uploadLimit.reset),
          },
        }
      );
    }
  }

  // General rate limiting for all requests
  const requestLimit = await checkRateLimit({
    tokensPerInterval: config.requestsPerMinute || 60, // 60 requests per minute
    interval: 60,
    identifier,
    prefix: 'request',
  });

  if (!requestLimit.success) {
    return NextResponse.json(
      {
        error: 'Rate limit exceeded',
        reset: requestLimit.reset,
      },
      {
        status: 429,
        headers: {
          'X-RateLimit-Limit': String(config.requestsPerMinute || 60),
          'X-RateLimit-Remaining': String(requestLimit.remaining),
          'X-RateLimit-Reset': String(requestLimit.reset),
        },
      }
    );
  }

  return null; // Continue with the request
}
