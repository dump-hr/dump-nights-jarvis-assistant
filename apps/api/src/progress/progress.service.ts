import { QuizStoreService } from '@jarvis/database';
import {
  MASTERY_THRESHOLD,
  NoteProgressDto,
  ProgressDto,
  QuizProgressDto,
} from '@jarvis/dto';
import { Injectable } from '@nestjs/common';

const WEAKEST_NOTES_LIMIT = 3;

const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);

type AttemptedQuiz = Awaited<
  ReturnType<QuizStoreService['listAttemptScores']>
>[number];

interface NoteTotals {
  path: string;
  correct: number;
  total: number;
  quizCount: number;
  attemptCount: number;
  lastAttemptAt: Date;
  retakeQuizId: string;
  retakeAccuracy: number;
}

@Injectable()
export class ProgressService {
  constructor(private readonly quizStore: QuizStoreService) {}

  async getProgress(): Promise<ProgressDto> {
    const attempted = (await this.quizStore.listAttemptScores()).filter(
      (quiz) => quiz._count.questions > 0,
    );
    const quizzes = attempted.map((quiz) => this.toQuizProgress(quiz));
    const notes = this.toNoteProgress(attempted, quizzes);

    const correct = sum(quizzes.map((quiz) => quiz.lastScore));
    const total = sum(quizzes.map((quiz) => quiz.total));

    return {
      overview: {
        correct,
        total,
        accuracy: total ? correct / total : null,
        quizCount: quizzes.length,
        attemptCount: sum(quizzes.map((quiz) => quiz.attemptCount)),
      },
      notes,
      weakestNotes: notes
        .filter((note) => note.accuracy < MASTERY_THRESHOLD)
        .slice(0, WEAKEST_NOTES_LIMIT),
      quizzes: [...quizzes].sort(
        (a, b) => b.lastAttemptAt.getTime() - a.lastAttemptAt.getTime(),
      ),
    };
  }

  private toQuizProgress(quiz: AttemptedQuiz): QuizProgressDto {
    const scores = quiz.attempts.map((attempt) => attempt._count.answers);
    const lastScore = scores[scores.length - 1];
    const previousScore = scores[scores.length - 2];

    return {
      quizId: quiz.id,
      title: quiz.title,
      notePath: quiz.documents[0]?.obsidianPath ?? null,
      total: quiz._count.questions,
      attemptCount: scores.length,
      bestScore: Math.max(...scores),
      lastScore,
      improvement:
        previousScore === undefined ? null : lastScore - previousScore,
      lastAttemptAt: quiz.attempts[quiz.attempts.length - 1].createdAt,
    };
  }

  private toNoteProgress(
    attempted: AttemptedQuiz[],
    quizzes: QuizProgressDto[],
  ): NoteProgressDto[] {
    const notes = new Map<string, NoteTotals>();

    attempted.forEach((quiz, index) => {
      const progress = quizzes[index];
      const accuracy = progress.lastScore / progress.total;

      for (const { obsidianPath: path } of quiz.documents) {
        const note = notes.get(path);
        if (!note) {
          notes.set(path, {
            path,
            correct: progress.lastScore,
            total: progress.total,
            quizCount: 1,
            attemptCount: progress.attemptCount,
            lastAttemptAt: progress.lastAttemptAt,
            retakeQuizId: progress.quizId,
            retakeAccuracy: accuracy,
          });
          continue;
        }

        note.correct += progress.lastScore;
        note.total += progress.total;
        note.quizCount += 1;
        note.attemptCount += progress.attemptCount;
        if (progress.lastAttemptAt > note.lastAttemptAt) {
          note.lastAttemptAt = progress.lastAttemptAt;
        }
        if (accuracy < note.retakeAccuracy) {
          note.retakeQuizId = progress.quizId;
          note.retakeAccuracy = accuracy;
        }
      }
    });

    return [...notes.values()]
      .map(({ retakeAccuracy: _, ...note }) => ({
        ...note,
        accuracy: note.correct / note.total,
      }))
      .sort(
        (a, b) =>
          a.accuracy - b.accuracy ||
          b.total - a.total ||
          a.path.localeCompare(b.path),
      );
  }
}
