import type { ModelsResponseDto } from '@jarvis/dto';
import { useQuery } from '@tanstack/react-query';
import { get } from './request';

export const useModels = () =>
  useQuery({
    queryKey: ['models'],
    queryFn: () => get<ModelsResponseDto>('/models'),
    staleTime: 60 * 60 * 1000,
  });
