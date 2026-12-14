import type { BriefingDto, BriefingTaskDto } from '@jarvis/dto';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { toErrorMessage } from '@/helpers';
import { get, patch } from './request';

const briefingKeys = {
  all: ['briefing'] as const,
  day: (date?: string) => ['briefing', date ?? 'today'] as const,
};

export const useBriefing = (date?: string) =>
  useQuery({
    queryKey: briefingKeys.day(date),
    queryFn: () => get<BriefingDto>(date ? `/briefing/${date}` : '/briefing'),
    staleTime: 5 * 60 * 1000,
    retry: false,
  });

const setTaskCompleted = (
  briefing: BriefingDto | undefined,
  taskId: string,
  completed: boolean,
) =>
  briefing?.tasks && {
    ...briefing,
    tasks: briefing.tasks.map((task) =>
      task.id === taskId ? { ...task, completed } : task,
    ),
  };

export const useToggleTask = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, listId, completed }: BriefingTaskDto) =>
      patch(
        `/tasks/${encodeURIComponent(listId)}/${encodeURIComponent(id)}`,
        { completed },
      ),
    onMutate: async ({ id, completed }) => {
      await queryClient.cancelQueries({ queryKey: briefingKeys.all });
      queryClient.setQueriesData<BriefingDto>(
        { queryKey: briefingKeys.all },
        (old) => setTaskCompleted(old, id, completed) ?? old,
      );
    },
    onError: (error, { id, completed }) => {
      queryClient.setQueriesData<BriefingDto>(
        { queryKey: briefingKeys.all },
        (old) => setTaskCompleted(old, id, !completed) ?? old,
      );
      toast.error(toErrorMessage(error));
    },
  });
};
