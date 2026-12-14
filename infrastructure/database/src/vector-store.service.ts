import type { PrismaClient } from './generated/client';
import {
  insertDocument,
  listIndexedDocuments,
  searchSimilarDocuments,
} from './generated/sql';

export class VectorStoreService {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly dimensions: number,
  ) {}

  async save(obsidianPath: string, vector: number[]): Promise<string> {
    const [row] = await this.prisma.$queryRawTyped(
      insertDocument(obsidianPath, this.toVectorLiteral(vector)),
    );
    return row.id;
  }

  async listIndexed(): Promise<Map<string, Date>> {
    const documents = await this.prisma.$queryRawTyped(listIndexedDocuments());
    return new Map(documents.map((doc) => [doc.obsidianPath, doc.updatedAt]));
  }

  async searchSimilar(vector: number[], limit = 5) {
    return this.prisma.$queryRawTyped(
      searchSimilarDocuments(this.toVectorLiteral(vector), limit),
    );
  }

  private toVectorLiteral(vector: number[]): string {
    if (vector.length !== this.dimensions) {
      throw new Error(
        `Expected ${this.dimensions} dimensions, got ${vector.length}`,
      );
    }
    return `[${vector.join(',')}]`;
  }
}
