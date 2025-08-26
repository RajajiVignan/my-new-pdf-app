import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { checkUserPermission } from '@/lib/session';
import { getCachedFile } from '@/lib/redis';

export async function GET(
  req: NextRequest,
  { params }: { params: { fileId: string } }
) {
  try {
    // Check if user is authenticated (any role can read)
    const { authorized, user } = await checkUserPermission(req);

    if (!authorized || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const fileId = params.fileId;

    // Try to get file from cache first
    const cachedFile = await getCachedFile(fileId);
    if (cachedFile) {
      return new NextResponse(cachedFile, {
        headers: {
          'Content-Type': 'application/pdf',
        },
      });
    }

    // If not in cache, get from database
    const file = await prisma.file.findUnique({
      where: { id: fileId },
      include: { user: true },
    });

    if (!file) {
      return NextResponse.json({ error: 'File not found' }, { status: 404 });
    }

    // Check if user has access to this file
    if (!file.isPublic && file.userId !== user.id && user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }

    // Return the file
    return new NextResponse(file.data, {
      headers: {
        'Content-Type': file.mimeType,
      },
    });
  } catch (error) {
    console.error('Error reading file:', error);
    return NextResponse.json(
      { error: 'Error reading file' },
      { status: 500 }
    );
  }
}
