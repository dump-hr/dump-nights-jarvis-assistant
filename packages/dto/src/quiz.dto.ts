export const QUIZ_CHOICES = ['A', 'B', 'C', 'D'] as const;

export type QuizChoice = (typeof QUIZ_CHOICES)[number];

export const MASTERY_THRESHOLD = 0.8;

export interface QuizSummaryDto {
  id: string;
  title: string;
  createdAt: Date;
  questionCount: number;
  notePath: string | null;
  attemptCount: number;
  lastScore: number | null;
}

export interface QuizQuestionDto {
  id: string;
  text: string;
  options: string[];
}

export interface QuizResponseDto {
  id: string;
  title: string;
  createdAt: Date;
  notePath: string | null;
  questions: QuizQuestionDto[];
}

export interface AttemptAnswerDto {
  questionId: string;
  answer: QuizChoice;
}

export interface SubmitAttemptDto {
  answers: AttemptAnswerDto[];
}

export interface AttemptQuestionResultDto {
  questionId: string;
  answer: QuizChoice;
  correctAnswer: QuizChoice;
  isCorrect: boolean;
  explanation?: string;
}

export interface AttemptResultDto {
  attemptId: string;
  score: number;
  total: number;
  results: AttemptQuestionResultDto[];
}

export interface QuizProgressDto {
  quizId: string;
  title: string;
  notePath: string | null;
  total: number;
  attemptCount: number;
  bestScore: number;
  lastScore: number;
  improvement: number | null;
  lastAttemptAt: Date;
}

export interface NoteProgressDto {
  path: string;
  correct: number;
  total: number;
  accuracy: number;
  quizCount: number;
  attemptCount: number;
  lastAttemptAt: Date;
  retakeQuizId: string;
}

export interface ProgressOverviewDto {
  correct: number;
  total: number;
  accuracy: number | null;
  quizCount: number;
  attemptCount: number;
}

export interface ProgressDto {
  overview: ProgressOverviewDto;
  notes: NoteProgressDto[];
  weakestNotes: NoteProgressDto[];
  quizzes: QuizProgressDto[];
}
