export const MAX_JOB_POSTING_LENGTH = 50000;

export const JOB_NOTE_PATH_PATTERN = /^Jobs\/[^/]+\.md$/;

export const CV_TYPES = ['base', 'tailored'] as const;

export type CvType = (typeof CV_TYPES)[number];

export interface CvDto {
  id: string;
  label: string;
  path: string;
  isBase: boolean;
  createdAt: Date;
}

export interface CvDetailDto extends CvDto {
  content: string;
}

export interface ListCvsQueryDto {
  type?: CvType;
}

export interface AnalyzeJobRequestDto {
  cvId?: string;
  text?: string;
  url?: string;
}

export interface TailorCvRequestDto {
  cvId?: string;
  jobPath: string;
}

export interface JobPostingDto {
  path: string;
  title: string;
}

export interface CvMatchDto {
  cv: CvDto;
  job: JobPostingDto;
  score: number;
  summary: string;
  matchingSkills: string[];
  missingSkills: string[];
}
