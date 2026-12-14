import { QuizStoreService } from '@jarvis/database';
import { Module } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { QuizzesController } from './quizzes.controller';
import { QuizzesService } from './quizzes.service';

@Module({
  controllers: [QuizzesController],
  exports: [QuizStoreService],
  providers: [
    QuizzesService,
    {
      provide: QuizStoreService,
      inject: [PrismaService],
      useFactory: (prisma: PrismaService) => new QuizStoreService(prisma),
    },
  ],
})
export class QuizzesModule {}
