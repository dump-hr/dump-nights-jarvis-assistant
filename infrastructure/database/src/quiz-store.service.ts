import type { Choice, PrismaClient } from './generated/client';

export interface QuizQuestionInput {
  text: string;
  options: string[];
  correctAnswer: Choice;
  explanation?: string;
}

const NOTE_PATH_SELECT = {
  orderBy: { obsidianPath: 'asc' },
  take: 1,
  select: { obsidianPath: true },
} as const;

const CORRECT_ANSWERS_COUNT = {
  _count: { select: { answers: { where: { isCorrect: true } } } },
} as const;

export class QuizStoreService {
  constructor(private readonly prisma: PrismaClient) {}

  async save(
    obsidianPath: string,
    title: string,
    questions: QuizQuestionInput[],
  ): Promise<string> {
    const document = await this.prisma.document.findUnique({
      where: { obsidianPath },
      select: { id: true },
    });
    if (!document) {
      throw new Error(`Document is not indexed: ${obsidianPath}`);
    }

    const quiz = await this.prisma.quiz.create({
      data: {
        title,
        documents: { connect: { id: document.id } },
        questions: {
          create: questions.map((question, position) => ({
            position,
            text: question.text,
            options: question.options,
            correctAnswer: question.correctAnswer,
            explanation: question.explanation,
          })),
        },
      },
      select: { id: true },
    });
    return quiz.id;
  }

  async list() {
    const quizzes = await this.prisma.quiz.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        title: true,
        createdAt: true,
        documents: NOTE_PATH_SELECT,
        _count: { select: { questions: true, attempts: true } },
        attempts: {
          orderBy: { createdAt: 'desc' },
          take: 1,
          select: CORRECT_ANSWERS_COUNT,
        },
      },
    });
    return quizzes.map((quiz) => ({
      id: quiz.id,
      title: quiz.title,
      createdAt: quiz.createdAt,
      questionCount: quiz._count.questions,
      notePath: quiz.documents[0]?.obsidianPath ?? null,
      attemptCount: quiz._count.attempts,
      lastScore: quiz.attempts[0]?._count.answers ?? null,
    }));
  }

  async get(id: string) {
    const quiz = await this.prisma.quiz.findUnique({
      where: { id },
      select: {
        id: true,
        title: true,
        createdAt: true,
        documents: NOTE_PATH_SELECT,
        questions: {
          orderBy: { position: 'asc' },
          select: { id: true, text: true, options: true },
        },
      },
    });
    if (!quiz) {
      return null;
    }

    return {
      id: quiz.id,
      title: quiz.title,
      createdAt: quiz.createdAt,
      notePath: quiz.documents[0]?.obsidianPath ?? null,
      questions: quiz.questions.map((question) => ({
        id: question.id,
        text: question.text,
        options: question.options as string[],
      })),
    };
  }

  async getForGrading(id: string) {
    return this.prisma.quiz.findUnique({
      where: { id },
      select: {
        questions: {
          select: { id: true, correctAnswer: true, explanation: true },
        },
      },
    });
  }

  async saveAttempt(
    quizId: string,
    answers: { questionId: string; answer: Choice; isCorrect: boolean }[],
  ): Promise<string> {
    const attempt = await this.prisma.quizAttempt.create({
      data: { quizId, answers: { create: answers } },
      select: { id: true },
    });
    return attempt.id;
  }

  async listAttemptScores() {
    return this.prisma.quiz.findMany({
      where: { attempts: { some: {} } },
      select: {
        id: true,
        title: true,
        documents: { select: { obsidianPath: true } },
        _count: { select: { questions: true } },
        attempts: {
          orderBy: { createdAt: 'asc' },
          select: { createdAt: true, ...CORRECT_ANSWERS_COUNT },
        },
      },
    });
  }
}
