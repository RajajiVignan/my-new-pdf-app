import { Redis } from 'ioredis';
import { getToken } from 'next-auth/jwt';
import { NextRequest } from 'next/server';

const redis = new Redis(process.env.REDIS_URL!);

export interface UserSession {
  id: string;
  email: string;
  role: 'USER' | 'ADMIN';
  sessionId: string;
}

export async function createUserSession(user: UserSession): Promise<void> {
  const sessionKey = `session:${user.sessionId}`;
  await redis.hmset(sessionKey, {
    id: user.id,
    email: user.email,
    role: user.role,
  });
  // Set session expiry to 24 hours
  await redis.expire(sessionKey, 24 * 60 * 60);
}

export async function getUserSession(sessionId: string): Promise<UserSession | null> {
  const sessionKey = `session:${sessionId}`;
  const session = await redis.hgetall(sessionKey);
  
  if (!session || Object.keys(session).length === 0) {
    return null;
  }

  return {
    id: session.id,
    email: session.email,
    role: session.role as 'USER' | 'ADMIN',
    sessionId,
  };
}

export async function deleteUserSession(sessionId: string): Promise<void> {
  const sessionKey = `session:${sessionId}`;
  await redis.del(sessionKey);
}

// Authorization middleware
export async function checkUserPermission(
  req: NextRequest,
  requiredRole?: 'USER' | 'ADMIN'
): Promise<{
  authorized: boolean;
  user?: UserSession;
}> {
  try {
    const token = await getToken({ req });
    
    if (!token) {
      return { authorized: false };
    }

    const session = await getUserSession(token.jti!);
    
    if (!session) {
      return { authorized: false };
    }

    // If a specific role is required, check it
    if (requiredRole && session.role !== requiredRole && session.role !== 'ADMIN') {
      return { authorized: false };
    }

    return { authorized: true, user: session };
  } catch (error) {
    console.error('Authorization error:', error);
    return { authorized: false };
  }
}
