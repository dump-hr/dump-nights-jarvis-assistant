import { AIService, CareerService as CoreCareerService } from '@jarvis/ai';
import { CvStoreService } from '@jarvis/database';
import {
  DocumentConverterService,
  ObsidianService,
  WebPageService,
} from '@jarvis/memory';
import { Module } from '@nestjs/common';
import { DocumentsModule } from '../documents/documents.module';
import { PrismaService } from '../prisma/prisma.service';
import { CareerController } from './career.controller';
import { CareerService } from './career.service';

@Module({
  imports: [DocumentsModule],
  controllers: [CareerController],
  exports: [CoreCareerService],
  providers: [
    CareerService,
    {
      provide: CvStoreService,
      inject: [PrismaService],
      useFactory: (prisma: PrismaService) => new CvStoreService(prisma),
    },
    {
      provide: WebPageService,
      useFactory: () => new WebPageService(),
    },
    {
      provide: CoreCareerService,
      inject: [
        AIService,
        ObsidianService,
        DocumentConverterService,
        WebPageService,
        CvStoreService,
      ],
      useFactory: (
        ai: AIService,
        obsidian: ObsidianService,
        converter: DocumentConverterService,
        webPages: WebPageService,
        cvStore: CvStoreService,
      ) =>
        new CoreCareerService({ ai, obsidian, converter, webPages, cvStore }),
    },
  ],
})
export class CareerModule {}
