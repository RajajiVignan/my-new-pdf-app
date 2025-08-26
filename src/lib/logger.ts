import { Redis } from 'ioredis';
import { prisma } from './db';
import { WebSocket } from 'ws';

const redis = new Redis(process.env.REDIS_URL!);

export enum LogLevel {
  INFO = 'info',
  WARN = 'warn',
  ERROR = 'error',
  SECURITY = 'security',
  AUDIT = 'audit'
}

export enum LogCategory {
  AUTH = 'authentication',
  FILE = 'file_operations',
  API = 'api_access',
  SYSTEM = 'system',
  ANALYTICS = 'analytics',
  ABUSE = 'abuse_detection'
}

interface LogEntry {
  timestamp: Date;
  level: LogLevel;
  category: LogCategory;
  message: string;
  userId?: string;
  metadata: Record<string, any>;
  ipAddress?: string;
  userAgent?: string;
}

class Logger {
  private wsClients: Set<WebSocket> = new Set();

  async log(entry: LogEntry): Promise<void> {
    try {
      // Store in database
      await prisma.systemLog.create({
        data: {
          level: entry.level,
          category: entry.category,
          message: entry.message,
          userId: entry.userId,
          metadata: entry.metadata,
          ipAddress: entry.ipAddress,
          userAgent: entry.userAgent,
        },
      });

      // Store in Redis for real-time monitoring
      const redisKey = `logs:${entry.category}:${new Date().toISOString().split('T')[0]}`;
      await redis.lpush(redisKey, JSON.stringify(entry));
      await redis.ltrim(redisKey, 0, 9999); // Keep last 10000 entries

      // Broadcast to WebSocket clients if it's a significant event
      if (entry.level === LogLevel.ERROR || entry.level === LogLevel.SECURITY) {
        this.broadcastToClients(entry);
      }

      // Check for abuse patterns
      if (entry.category === LogCategory.API || entry.category === LogCategory.AUTH) {
        await this.checkForAbuse(entry);
      }
    } catch (error) {
      console.error('Logging error:', error);
    }
  }

  private async checkForAbuse(entry: LogEntry): Promise<void> {
    if (!entry.ipAddress) return;

    const key = `abuse:${entry.ipAddress}:${entry.category}`;
    const count = await redis.incr(key);
    await redis.expire(key, 3600); // Expire after 1 hour

    // Threshold checks
    const thresholds = {
      [LogCategory.AUTH]: 5,  // 5 failed auth attempts
      [LogCategory.API]: 100, // 100 API requests
    };

    if (count >= thresholds[entry.category]) {
      await this.log({
        timestamp: new Date(),
        level: LogLevel.SECURITY,
        category: LogCategory.ABUSE,
        message: `Potential abuse detected from IP ${entry.ipAddress}`,
        metadata: {
          category: entry.category,
          count,
          threshold: thresholds[entry.category],
        },
        ipAddress: entry.ipAddress,
      });

      // Add IP to blocklist
      await redis.sadd('blocklist:ips', entry.ipAddress);
      await redis.expire(`blocklist:ips`, 24 * 3600); // Block for 24 hours
    }
  }

  registerWebSocketClient(ws: WebSocket): void {
    this.wsClients.add(ws);
    ws.on('close', () => this.wsClients.delete(ws));
  }

  private broadcastToClients(entry: LogEntry): void {
    const message = JSON.stringify({
      type: 'log',
      data: entry,
    });

    this.wsClients.forEach(client => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(message);
      }
    });
  }

  async getLogs(
    category?: LogCategory,
    level?: LogLevel,
    startDate?: Date,
    endDate?: Date,
    limit: number = 100
  ) {
    return prisma.systemLog.findMany({
      where: {
        category: category,
        level: level,
        timestamp: {
          gte: startDate,
          lte: endDate,
        },
      },
      orderBy: {
        timestamp: 'desc',
      },
      take: limit,
    });
  }

  async getAbuseReports(hours: number = 24) {
    const startDate = new Date(Date.now() - hours * 3600 * 1000);
    return prisma.systemLog.findMany({
      where: {
        category: LogCategory.ABUSE,
        timestamp: {
          gte: startDate,
        },
      },
      orderBy: {
        timestamp: 'desc',
      },
    });
  }
}

export const logger = new Logger();
