import {
  QUIZ_CHOICES,
  type AttemptAnswerDto,
  type QuizChoice,
  type SubmitAttemptDto,
} from '@jarvis/dto';
import { Type } from 'class-transformer';
import { IsArray, IsIn, IsUUID, ValidateNested } from 'class-validator';

export class AttemptAnswerBody implements AttemptAnswerDto {
  @IsUUID()
  questionId: string;

  @IsIn(QUIZ_CHOICES)
  answer: QuizChoice;
}

export class SubmitAttemptBody implements SubmitAttemptDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AttemptAnswerBody)
  answers: AttemptAnswerBody[];
}
