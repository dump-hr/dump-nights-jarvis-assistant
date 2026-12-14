import type { PrismaClient } from './generated/client';

export interface CvRecord {
  id: string;
  label: string;
  obsidianPath: string;
  isBase: boolean;
  createdAt: Date;
}

export class CvStoreService {
  constructor(private readonly prisma: PrismaClient) {}

  create(data: {
    label: string;
    obsidianPath: string;
    isBase: boolean;
  }): Promise<CvRecord> {
    return this.prisma.cv.create({ data });
  }

  list(filter: { isBase?: boolean } = {}): Promise<CvRecord[]> {
    return this.prisma.cv.findMany({
      where: { isBase: filter.isBase },
      orderBy: { createdAt: 'desc' },
    });
  }

  findById(id: string): Promise<CvRecord | null> {
    return this.prisma.cv.findUnique({ where: { id } });
  }

  findLatestBase(): Promise<CvRecord | null> {
    return this.prisma.cv.findFirst({
      where: { isBase: true },
      orderBy: { createdAt: 'desc' },
    });
  }
}
