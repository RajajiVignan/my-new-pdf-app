import { NextRequest, NextResponse } from 'next/server';
import { saveFile, fileExists } from '@/lib/db';
import { cacheFile } from '@/lib/redis';
import { checkUserPermission } from '@/lib/session';

export const config = {
  api: {
    bodyParser: false,
  },
};

export async function POST(req: NextRequest) {
  try {
    const { authorized, user } = await checkUserPermission(req, 'ADMIN');

    if (!authorized || !user) {
      return NextResponse.json({ error: 'Unauthorized - Admin access required' }, { status: 401 });
    }

    const formData = await req.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    // Check if file already exists for this user
    const exists = await fileExists(file.name, token.sub as string);
    if (exists) {
      return NextResponse.json(
        { error: 'File already exists' },
        { status: 409 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());

    // Save file to database
    const savedFile = await saveFile(
      file.name,
      file.type,
      buffer,
      token.sub as string
    );

    // Cache the file in Redis
    await cacheFile(savedFile.id, buffer);

    return NextResponse.json({ 
      success: true,
      fileId: savedFile.id
    });

  } catch (error) {
    console.error('Upload error:', error);
    return NextResponse.json(
      { error: 'Error uploading file' },
      { status: 500 }
    );
  }
}
