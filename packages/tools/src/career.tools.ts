import {
  CV_TYPES,
  type CvDetailDto,
  type CvDto,
  type CvMatchDto,
  type CvType,
} from '@jarvis/dto';
import type { Tool } from './tool';

export interface AnalyzeJobInput {
  text?: string;
  url?: string;
  cvId?: string;
}

export interface TailorCvInput {
  jobPath: string;
  cvId?: string;
}

export interface CareerOperations {
  listCvs(type?: CvType): Promise<CvDto[]>;
  analyzeJob(input: AnalyzeJobInput): Promise<CvMatchDto>;
  tailorCv(input: TailorCvInput): Promise<CvDetailDto>;
}

export interface CareerToolsDeps {
  career: CareerOperations;
}

export function createCareerTools({ career }: CareerToolsDeps): Tool[] {
  const listCvs: Tool = {
    definition: {
      name: 'list_cvs',
      description:
        "Lists the user's CVs, newest first. Base CVs are the user's own; tailored ones were adapted to a job.",
      parameters: {
        type: 'object',
        properties: {
          type: {
            type: 'string',
            description: 'Only base or only tailored CVs. Omit for all.',
            enum: [...CV_TYPES],
          },
        },
        required: [],
      },
    },
    async execute({ type }: { type?: CvType }) {
      const cvs = await career.listCvs(type);
      return cvs.map(({ id, label, isBase, createdAt }) => ({
        id,
        label,
        isBase,
        createdAt,
      }));
    },
  };

  const analyzeJobPosting: Tool = {
    definition: {
      name: 'analyze_job_posting',
      description:
        "Saves a job posting as a note and compares it with the user's CV. Returns a match score from 0 to 100, matching and missing skills, a short summary and the jobPath needed by tailor_cv. Give either the pasted text or a link to a public job page.",
      parameters: {
        type: 'object',
        properties: {
          text: {
            type: 'string',
            description: 'The full text of the job posting, as the user gave it.',
          },
          url: {
            type: 'string',
            description: 'Link to a public job posting page.',
          },
          cvId: {
            type: 'string',
            description:
              "Id of the user's base CV from list_cvs. Omit to use the latest one.",
          },
        },
        required: [],
      },
    },
    async execute(input: AnalyzeJobInput) {
      const match = await career.analyzeJob(input);
      return {
        jobPath: match.job.path,
        jobTitle: match.job.title,
        cvLabel: match.cv.label,
        score: match.score,
        summary: match.summary,
        matchingSkills: match.matchingSkills,
        missingSkills: match.missingSkills,
      };
    },
  };

  const tailorCv: Tool = {
    definition: {
      name: 'tailor_cv',
      description:
        "Writes a version of the user's CV adapted to a job posting and saves it as a new note. It only reorders and rephrases real experience and never changes the original CV. Call analyze_job_posting first to get the jobPath.",
      parameters: {
        type: 'object',
        properties: {
          jobPath: {
            type: 'string',
            description:
              'Path of the job posting note returned by analyze_job_posting.',
          },
          cvId: {
            type: 'string',
            description:
              "Id of the user's base CV from list_cvs. Omit to use the latest one.",
          },
        },
        required: ['jobPath'],
      },
    },
    async execute(input: TailorCvInput) {
      const cv = await career.tailorCv(input);
      return { id: cv.id, label: cv.label, path: cv.path };
    },
  };

  return [listCvs, analyzeJobPosting, tailorCv];
}
