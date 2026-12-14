import {
  AttemptResultDto,
  QuizResponseDto,
  QuizSummaryDto,
} from '@jarvis/dto';
import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import { SubmitAttemptBody } from './dto/submit-attempt.dto';
import { QuizzesService } from './quizzes.service';

@Controller('quizzes')
export class QuizzesController {
  constructor(private readonly quizzesService: QuizzesService) {}

  @Get()
  list(): Promise<QuizSummaryDto[]> {
    return this.quizzesService.list();
  }

  @Get(':id')
  get(@Param('id', ParseUUIDPipe) id: string): Promise<QuizResponseDto> {
    return this.quizzesService.get(id);
  }

  @Post(':id/attempts')
  submitAttempt(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: SubmitAttemptBody,
  ): Promise<AttemptResultDto> {
    return this.quizzesService.submitAttempt(id, body);
  }
}
