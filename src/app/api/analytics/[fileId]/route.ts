import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { getFileAnalytics, generateFileUsageReport } from '@/lib/analytics';
import { rateLimiter } from '@/lib/rateLimit';

export async function GET(
  req: NextRequest,
  { params }: { params: { fileId: string } }
) {
  try {
    // Check rate limiting
    const rateLimitResult = await rateLimiter(req, {
      requestsPerMinute: 30, // Lower limit for analytics endpoints
    });

    if (rateLimitResult) {
      return rateLimitResult;
    }

    const session = await getServerSession(authOptions);

    if (!session?.user || session.user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Unauthorized - Admin access required' },
        { status: 401 }
      );
    }

    const fileId = params.fileId;
    const detailed = req.nextUrl.searchParams.get('detailed') === 'true';

    if (detailed) {
      const report = await generateFileUsageReport(fileId);
      return NextResponse.json(report);
    } else {
      const analytics = await getFileAnalytics(fileId);
      return NextResponse.json(analytics);
    }
  } catch (error) {
    console.error('Analytics error:', error);
    return NextResponse.json(
      { error: 'Error fetching analytics' },
      { status: 500 }
    );
  }
}
