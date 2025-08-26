import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma = globalForPrisma.prisma || new PrismaClient();

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}

export async function saveFile(
  name: string,
  mimeType: string,
  data: Buffer,
  userId: string
) {
  return prisma.file.create({
    data: {
      name,
      mimeType,
      data,
      userId,
    },
  });
}

export async function getFile(fileId: string) {
  return prisma.file.findUnique({
    where: {
      id: fileId,
    },
  });
}

export async function fileExists(name: string, userId: string) {
  const count = await prisma.file.count({
    where: {
      name,
      userId,
    },
  });
  return count > 0;
}
