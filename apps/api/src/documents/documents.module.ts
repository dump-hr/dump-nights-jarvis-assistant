import { AppConfig } from '@jarvis/config';
import { VectorStoreService } from '@jarvis/database';
import {
  DocumentConverterService,
  EmbeddingsService,
  ObsidianService,
} from '@jarvis/memory';
import { Logger, Module } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { DocumentsController } from './documents.controller';
import { DocumentsService } from './documents.service';
import { VaultIndexService } from './vault-index.service';

@Module({
  controllers: [DocumentsController],
  exports: [
    DocumentsService,
    ObsidianService,
    EmbeddingsService,
    VectorStoreService,
    DocumentConverterService,
  ],
  providers: [
    DocumentsService,
    VaultIndexService,
    {
      provide: DocumentConverterService,
      useFactory: () => new DocumentConverterService(),
    },
    {
      provide: ObsidianService,
      inject: [AppConfig],
      useFactory: (config: AppConfig) => {
        if (!config.obsidian) {
          new Logger('ObsidianService').warn(
            'OBSIDIAN_API_KEY is not set. Notes and document upload are disabled.',
          );
        }
        return new ObsidianService(config.obsidian);
      },
    },
    {
      provide: EmbeddingsService,
      inject: [AppConfig],
      useFactory: (config: AppConfig) =>
        new EmbeddingsService({
          apiKey: config.gemini.apiKey,
          dimensions: config.embedding.dimensions,
        }),
    },
    {
      provide: VectorStoreService,
      inject: [PrismaService, AppConfig],
      useFactory: (prisma: PrismaService, config: AppConfig) =>
        new VectorStoreService(prisma, config.embedding.dimensions),
    },
  ],
})
export class DocumentsModule {}
