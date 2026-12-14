import type {
  AnalyzeJobRequestDto,
  CvDetailDto,
  CvDto,
  CvMatchDto,
  CvType,
  TailorCvRequestDto,
} from '@jarvis/dto';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { get, post } from './request';

const careerKeys = {
  allCvs: ['career', 'cvs'] as const,
  cvs: (type?: CvType) => ['career', 'cvs', type ?? 'all'] as const,
  cv: (id: string) => ['career', 'cv', id] as const,
};

export const useCvs = (type?: CvType) =>
  useQuery({
    queryKey: careerKeys.cvs(type),
    queryFn: () => get<CvDto[]>('/career/cvs', { params: { type } }),
  });

export const useCv = (id: string | null) =>
  useQuery({
    queryKey: careerKeys.cv(id ?? ''),
    queryFn: () => get<CvDetailDto>(`/career/cvs/${id}`),
    enabled: !!id,
  });

export const useImportCv = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (file: File) => {
      const form = new FormData();
      form.append('file', file);
      return post<CvDto>('/career/cvs', form);
    },
    onSuccess: () => {
      toast.success('CV imported');
      return queryClient.invalidateQueries({ queryKey: careerKeys.allCvs });
    },
  });
};

export const useAnalyzeJob = () =>
  useMutation({
    mutationFn: (body: AnalyzeJobRequestDto) =>
      post<CvMatchDto>('/career/analyze', body),
  });

export const useTailorCv = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: TailorCvRequestDto) =>
      post<CvDetailDto>('/career/tailor', body),
    onSuccess: (cv) => {
      toast.success('Tailored CV saved to your vault');
      queryClient.setQueryData(careerKeys.cv(cv.id), cv);
      return queryClient.invalidateQueries({ queryKey: careerKeys.allCvs });
    },
  });
};
