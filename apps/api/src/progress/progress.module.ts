import { Module } from '@nestjs/common';
import { QuizzesModule } from '../quizzes/quizzes.module';
import { ProgressController } from './progress.controller';
import { ProgressService } from './progress.service';

@Module({
  imports: [QuizzesModule],
  controllers: [ProgressController],
  providers: [ProgressService],
})
export class ProgressModule {}
