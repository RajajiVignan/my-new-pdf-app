import { prisma } from './db';
import { Redis } from 'ioredis';

const redis = new Redis(process.env.REDIS_URL!);

export interface FileAnalytics {
  totalDownloads: number;
  uniqueUsers: number;
  averageProcessingTime: number;
  failedAttempts: number;
  lastAccessed: Date;
}

export async function trackFileAccess(
  fileId: string,
  userId: string,
  accessType: 'view' | 'download' | 'process',
  metadata: {
    processingTime?: number;
    success: boolean;
    errorMessage?: string;
    ipAddress?: string;
    userAgent?: string;
  }
) {
  try {
    // Record access in database
    await prisma.fileAccess.create({
      data: {
        fileId,
        userId,
        accessType,
        success: metadata.success,
        errorMsg: metadata.errorMessage,
        ipAddress: metadata.ipAddress,
        userAgent: metadata.userAgent,
      },
    });

    // Update analytics in Redis for quick access
    const analytics = {
      accessCount: await redis.hincrby(`file:${fileId}:stats`, 'accessCount', 1),
      uniqueUsers: await redis.pfadd(`file:${fileId}:users`, userId),
      processingTime: metadata.processingTime,
      lastAccessed: new Date().toISOString(),
    };

    if (metadata.processingTime) {
      await redis.hset(
        `file:${fileId}:stats`,
        'totalProcessingTime',
        (Number(await redis.hget(`file:${fileId}:stats`, 'totalProcessingTime')) || 0) + metadata.processingTime
      );
    }

    if (!metadata.success) {
      await redis.hincrby(`file:${fileId}:stats`, 'failedAttempts', 1);
    }

    return analytics;
  } catch (error) {
    console.error('Error tracking file access:', error);
    throw error;
  }
}

export async function getFileAnalytics(fileId: string): Promise<FileAnalytics> {
  const [dbStats, redisStats] = await Promise.all([
    prisma.fileAccess.groupBy({
      by: ['fileId'],
      where: { fileId },
      _count: {
        id: true,
        userId: true,
      },
      _avg: {
        processingTime: true,
      },
    }),
    redis.hgetall(`file:${fileId}:stats`),
  ]);

  return {
    totalDownloads: parseInt(redisStats.accessCount) || 0,
    uniqueUsers: await redis.pfcount(`file:${fileId}:users`),
    averageProcessingTime: parseFloat(redisStats.averageProcessingTime) || 0,
    failedAttempts: parseInt(redisStats.failedAttempts) || 0,
    lastAccessed: new Date(redisStats.lastAccessed || Date.now()),
  };
}

export async function generateFileUsageReport(fileId: string) {
  const [analytics, accessLogs] = await Promise.all([
    getFileAnalytics(fileId),
    prisma.fileAccess.findMany({
      where: { fileId },
      include: {
        user: {
          select: {
            email: true,
            role: true,
          },
        },
      },
      orderBy: {
        timestamp: 'desc',
      },
      take: 100,
    }),
  ]);

  return {
    analytics,
    accessLogs,
    generateDate: new Date(),
  };
}
