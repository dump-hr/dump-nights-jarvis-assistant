import type {
  AttemptResultDto,
  ProgressDto,
  QuizResponseDto,
  QuizSummaryDto,
  SubmitAttemptDto,
} from '@jarvis/dto';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { get, post } from './request';

export const quizKeys = {
  list: ['quizzes', 'list'] as const,
  detail: (id: string) => ['quizzes', 'detail', id] as const,
  progress: ['progress'] as const,
};

const solvable = (quizzes: QuizSummaryDto[]) =>
  quizzes.filter((quiz) => quiz.questionCount > 0);

export const useQuizzes = () =>
  useQuery({
    queryKey: quizKeys.list,
    queryFn: () => get<QuizSummaryDto[]>('/quizzes'),
    select: solvable,
  });

export const useQuiz = (id: string) =>
  useQuery({
    queryKey: quizKeys.detail(id),
    queryFn: () => get<QuizResponseDto>(`/quizzes/${id}`),
    staleTime: Infinity,
    retry: false,
  });

export const useSubmitAttempt = (quizId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: SubmitAttemptDto) =>
      post<AttemptResultDto>(`/quizzes/${quizId}/attempts`, body),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: quizKeys.list });
      void queryClient.invalidateQueries({ queryKey: quizKeys.progress });
    },
  });
};

export const useProgress = () =>
  useQuery({
    queryKey: quizKeys.progress,
    queryFn: () => get<ProgressDto>('/progress'),
  });
