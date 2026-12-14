import { QuizStoreService } from '@jarvis/database';
import {
  AttemptResultDto,
  QuizResponseDto,
  QuizSummaryDto,
  SubmitAttemptDto,
} from '@jarvis/dto';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

@Injectable()
export class QuizzesService {
  constructor(private readonly quizStore: QuizStoreService) {}

  list(): Promise<QuizSummaryDto[]> {
    return this.quizStore.list();
  }

  async get(id: string): Promise<QuizResponseDto> {
    const quiz = await this.quizStore.get(id);
    if (!quiz) {
      throw new NotFoundException(`Quiz not found: ${id}`);
    }
    return quiz;
  }

  async submitAttempt(
    id: string,
    { answers }: SubmitAttemptDto,
  ): Promise<AttemptResultDto> {
    const quiz = await this.quizStore.getForGrading(id);
    if (!quiz) {
      throw new NotFoundException(`Quiz not found: ${id}`);
    }

    if (quiz.questions.length === 0) {
      throw new BadRequestException('Quiz has no questions');
    }

    if (answers.length !== quiz.questions.length) {
      throw new BadRequestException(
        'Answer every question of the quiz exactly once',
      );
    }

    const results = quiz.questions.map((question) => {
      const answer = answers.find((a) => a.questionId === question.id);
      if (!answer) {
        throw new BadRequestException(
          `Missing answer for question ${question.id}`,
        );
      }

      return {
        questionId: question.id,
        answer: answer.answer,
        correctAnswer: question.correctAnswer,
        isCorrect: answer.answer === question.correctAnswer,
        explanation: question.explanation ?? undefined,
      };
    });

    const attemptId = await this.quizStore.saveAttempt(
      id,
      results.map(({ questionId, answer, isCorrect }) => ({
        questionId,
        answer,
        isCorrect,
      })),
    );

    return {
      attemptId,
      score: results.filter((result) => result.isCorrect).length,
      total: results.length,
      results,
    };
  }
}
