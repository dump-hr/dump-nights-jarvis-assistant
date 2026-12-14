import type { CvRecord, CvStoreService } from '@jarvis/database';
import {
  JOB_NOTE_PATH_PATTERN,
  MAX_JOB_POSTING_LENGTH,
  type CvDetailDto,
  type CvDto,
  type CvMatchDto,
  type CvType,
  type JobPostingDto,
} from '@jarvis/dto';
import type {
  DocumentConverterService,
  DocumentInput,
  ObsidianService,
  WebPageService,
} from '@jarvis/memory';
import type {
  AnalyzeJobInput,
  CareerOperations,
  TailorCvInput,
} from '@jarvis/tools';
import path from 'node:path';
import type { AIService } from './ai.service';
import {
  cvMatchSchema,
  cvMatchSystemPrompt,
  cvMatchUserPrompt,
  cvTailorSystemPrompt,
} from './prompts';
import { MessageRole } from './types';

const CV_FOLDER = 'CV';
const TAILORED_CV_FOLDER = `${CV_FOLDER}/Tailored`;
const JOBS_FOLDER = 'Jobs';

const MAX_TITLE_LENGTH = 80;
const MAX_FILE_NAME_LENGTH = 60;
const MISSING_JOB_POSTING = 'Paste the job posting or give a link to it';

export interface CareerServiceDeps {
  ai: AIService;
  obsidian: ObsidianService;
  converter: DocumentConverterService;
  webPages: WebPageService;
  cvStore: CvStoreService;
}

export class CareerError extends Error {
  constructor(
    message: string,
    readonly kind: 'not_found' | 'invalid',
  ) {
    super(message);
    this.name = 'CareerError';
  }
}

interface MatchAnalysis {
  score: number;
  summary: string;
  matchingSkills: string[];
  missingSkills: string[];
}

export class CareerService implements CareerOperations {
  constructor(private readonly deps: CareerServiceDeps) {}

  async importCv(file: DocumentInput): Promise<CvDto> {
    const { markdown } = await this.deps.converter.convert(file);
    const label = path.parse(file.filename).name || 'CV';
    const obsidianPath = `${CV_FOLDER}/${toFileName(label)}-${Date.now()}.md`;

    await this.deps.obsidian.writeNote(obsidianPath, markdown);
    const cv = await this.deps.cvStore.create({
      label,
      obsidianPath,
      isBase: true,
    });
    return toCvDto(cv);
  }

  async listCvs(type?: CvType): Promise<CvDto[]> {
    const cvs = await this.deps.cvStore.list({
      isBase: type ? type === 'base' : undefined,
    });
    return cvs.map(toCvDto);
  }

  async getCv(id: string): Promise<CvDetailDto> {
    const cv = await this.deps.cvStore.findById(id);
    if (!cv) {
      throw new CareerError(`CV not found: ${id}`, 'not_found');
    }
    const content = await this.deps.obsidian.readNote(cv.obsidianPath);
    return { ...toCvDto(cv), content };
  }

  async saveJobPosting({
    text,
    url,
  }: Pick<AnalyzeJobInput, 'text' | 'url'>): Promise<JobPostingDto> {
    let title: string;
    let body: string;
    let source: string | undefined;

    if (text?.trim()) {
      body = text.trim();
      title = titleFromText(body);
    } else if (url?.trim()) {
      const page = await this.deps.webPages.fetch(url.trim());
      body = page.text.slice(0, MAX_JOB_POSTING_LENGTH);
      title = page.title || titleFromText(page.text);
      source = page.url;
    } else {
      throw new CareerError(MISSING_JOB_POSTING, 'invalid');
    }

    title = truncate(title || 'Job posting', MAX_TITLE_LENGTH);
    const notePath = `${JOBS_FOLDER}/${toFileName(title)}-${Date.now()}.md`;
    const note = [
      `# ${title}`,
      source ? `Source: ${source}` : undefined,
      body,
    ]
      .filter(Boolean)
      .join('\n\n');

    await this.deps.obsidian.writeNote(notePath, `${note}\n`);
    return { path: notePath, title };
  }

  async analyzeJob(input: AnalyzeJobInput): Promise<CvMatchDto> {
    if (!input.text?.trim() && !input.url?.trim()) {
      throw new CareerError(MISSING_JOB_POSTING, 'invalid');
    }
    const cv = await this.resolveBaseCv(input.cvId);
    const job = await this.saveJobPosting(input);

    const [cvText, jobText] = await Promise.all([
      this.deps.obsidian.readNote(cv.obsidianPath),
      this.deps.obsidian.readNote(job.path),
    ]);

    const analysis = await this.deps.ai.generateJson<MatchAnalysis>({
      systemPrompt: cvMatchSystemPrompt,
      schema: cvMatchSchema,
      messages: [
        { role: MessageRole.User, content: cvMatchUserPrompt(cvText, jobText) },
      ],
    });

    return {
      cv: toCvDto(cv),
      job,
      score: Math.min(100, Math.max(0, Math.round(Number(analysis.score) || 0))),
      summary: analysis.summary ?? '',
      matchingSkills: cleanList(analysis.matchingSkills),
      missingSkills: cleanList(analysis.missingSkills),
    };
  }

  async tailorCv({ jobPath, cvId }: TailorCvInput): Promise<CvDetailDto> {
    if (!JOB_NOTE_PATH_PATTERN.test(jobPath)) {
      throw new CareerError(
        `Not a job posting note: ${jobPath}. Analyze the job posting first.`,
        'invalid',
      );
    }

    const base = await this.resolveBaseCv(cvId);
    const [cvText, jobText] = await Promise.all([
      this.deps.obsidian.readNote(base.obsidianPath),
      this.deps.obsidian.readNote(jobPath),
    ]);

    const response = await this.deps.ai.generate({
      systemPrompt: cvTailorSystemPrompt,
      messages: [
        { role: MessageRole.User, content: cvMatchUserPrompt(cvText, jobText) },
      ],
    });
    if (response.type !== 'text' || !response.text.trim()) {
      throw new Error('The AI did not return a tailored CV');
    }
    const content = stripCodeFence(response.text);

    const jobTitle = titleFromText(jobText) || 'Job';
    const label = truncate(`${base.label} - ${jobTitle}`, MAX_TITLE_LENGTH);
    const obsidianPath = `${TAILORED_CV_FOLDER}/${toFileName(label)}-${Date.now()}.md`;

    await this.deps.obsidian.writeNote(obsidianPath, `${content}\n`);
    const cv = await this.deps.cvStore.create({
      label,
      obsidianPath,
      isBase: false,
    });
    return { ...toCvDto(cv), content };
  }

  private async resolveBaseCv(cvId?: string): Promise<CvRecord> {
    const cv = cvId
      ? await this.deps.cvStore.findById(cvId)
      : await this.deps.cvStore.findLatestBase();

    if (!cv) {
      throw new CareerError(
        cvId
          ? `CV not found: ${cvId}`
          : 'No CV has been imported yet. Upload your CV first.',
        'not_found',
      );
    }
    if (!cv.isBase) {
      throw new CareerError(
        'Use your own CV, not a tailored one, as the starting point',
        'invalid',
      );
    }
    return cv;
  }
}

function toCvDto(cv: CvRecord): CvDto {
  return {
    id: cv.id,
    label: cv.label,
    path: cv.obsidianPath,
    isBase: cv.isBase,
    createdAt: cv.createdAt,
  };
}

function titleFromText(text: string): string {
  const line = text
    .split('\n')
    .map((value) => value.replace(/^[#>*\-\s]+/, '').trim())
    .find(Boolean);
  return truncate(line ?? '', MAX_TITLE_LENGTH);
}

function truncate(text: string, length: number): string {
  return text.length > length ? `${text.slice(0, length - 1).trim()}…` : text;
}

function toFileName(text: string): string {
  return (
    text
      .replace(/[\\/:*?"<>|#^[\]…]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, MAX_FILE_NAME_LENGTH)
      .trim() || 'note'
  );
}

function cleanList(values: unknown): string[] {
  if (!Array.isArray(values)) return [];
  return [
    ...new Set(
      values
        .filter((value): value is string => typeof value === 'string')
        .map((value) => value.trim())
        .filter(Boolean),
    ),
  ];
}

function stripCodeFence(text: string): string {
  return text
    .trim()
    .replace(/^```(?:markdown|md)?\s*\n/i, '')
    .replace(/\n```$/, '')
    .trim();
}
