import {
  AIService,
  type BriefingEvent,
  briefingPrompt,
  type BriefingQuizResult,
  type BriefingTask,
  MessageRole,
} from '@jarvis/ai';
import {
  type Agenda,
  CalendarService,
  type Task,
  TasksService,
} from '@jarvis/calendar';
import { AppConfig } from '@jarvis/config';
import type { BriefingEventDto, BriefingTaskDto } from '@jarvis/dto';
import { ObsidianService } from '@jarvis/memory';
import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { createHash } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service';

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const QUIZ_LOOKBACK_DAYS = 7;
const QUIZ_LIMIT = 10;
const DAY_MS = 24 * 60 * 60 * 1000;
const UNTITLED = 'untitled';
const SOURCES_PROPERTY = /^---\r?\njarvis-sources: (\w+)\r?\n---\s*/;

export interface BriefingSources {
  events: BriefingEventDto[] | null;
  tasks: BriefingTaskDto[] | null;
  dailyNote: string | null;
  quizResults: BriefingQuizResult[];
}

export class BriefingGenerationError extends Error {
  constructor(date: string, options?: ErrorOptions) {
    super(`Briefing for ${date} could not be generated`, options);
    this.name = 'BriefingGenerationError';
  }
}

@Injectable()
export class BriefingService {
  private readonly logger = new Logger(BriefingService.name);

  constructor(
    private readonly ai: AIService,
    private readonly calendar: CalendarService,
    private readonly tasks: TasksService,
    private readonly obsidian: ObsidianService,
    private readonly prisma: PrismaService,
    private readonly config: AppConfig,
  ) {}

  today(): string {
    return this.formatDate(new Date());
  }

  async getSources(date: string): Promise<BriefingSources> {
    this.assertDate(date);

    const [agenda, tasks, dailyNote, quizResults] = await Promise.all([
      this.collectAgenda(date),
      this.collectTasks(date),
      this.collectDailyNote(date),
      this.collectQuizResults(),
    ]);

    return {
      events: agenda && this.toEventDtos(agenda),
      tasks: tasks && this.toTaskDtos(tasks, agenda?.taskSlots ?? [], date),
      dailyNote,
      quizResults,
    };
  }

  private async collectAgenda(date: string): Promise<Agenda | null> {
    const from = this.startOfDay(date);
    const to = new Date(this.startOfDay(this.nextDate(date)).getTime() - 1);

    try {
      return await this.calendar.listAgenda(from, to);
    } catch (error) {
      this.logger.warn(`Skipping calendar: ${String(error)}`);
      return null;
    }
  }

  private async collectTasks(date: string): Promise<Task[] | null> {
    try {
      return await this.tasks.listTasks({ dueTo: date });
    } catch (error) {
      this.logger.warn(`Skipping tasks: ${String(error)}`);
      return null;
    }
  }

  private toEventDtos({ events }: Agenda): BriefingEventDto[] {
    return events.map(({ id, title, start, end, location }) => ({
      id,
      title,
      start: start || undefined,
      end: end || undefined,
      location,
    }));
  }

  private toTaskDtos(
    tasks: Task[],
    slots: Agenda['taskSlots'],
    date: string,
  ): BriefingTaskDto[] {
    const slotByLink = new Map(slots.map((slot) => [slot.taskLinkId, slot]));

    return tasks
      .map(({ id, listId, linkId, title, due, completed }) => {
        const slot = linkId ? slotByLink.get(linkId) : undefined;
        return {
          id,
          listId,
          title,
          due,
          start: slot?.start,
          end: slot?.end || undefined,
          overdue: !!due && due < date,
          completed,
        };
      })
      .sort(
        (a, b) =>
          Number(b.overdue) - Number(a.overdue) ||
          (a.start ?? '~').localeCompare(b.start ?? '~'),
      );
  }

  async getOrCreate(
    date = this.today(),
    sources?: BriefingSources,
  ): Promise<string> {
    this.assertDate(date);
    const prompt = this.buildPrompt(
      date,
      sources ?? (await this.getSources(date)),
    );
    const fingerprint = createHash('sha1')
      .update(prompt)
      .digest('hex')
      .slice(0, 12);

    const existing = await this.obsidian.findNote(this.briefingPath(date));
    const saved = existing ? SOURCES_PROPERTY.exec(existing)?.[1] : undefined;

    if (existing && saved === fingerprint) {
      return existing.replace(SOURCES_PROPERTY, '').trim();
    }
    return this.generate(date, prompt, fingerprint);
  }

  private buildPrompt(
    date: string,
    { events, tasks, dailyNote, quizResults }: BriefingSources,
  ): string {
    return briefingPrompt({
      date,
      events: this.toPromptEvents(events ?? []),
      tasks: this.toPromptTasks(tasks ?? []),
      dailyNote,
      quizResults,
      unavailable: [
        ...(events ? [] : ['Google Calendar']),
        ...(tasks ? [] : ['Google Tasks']),
      ],
    });
  }

  private async generate(
    date: string,
    prompt: string,
    fingerprint: string,
  ): Promise<string> {
    let response: Awaited<ReturnType<AIService['generate']>>;
    try {
      response = await this.ai.generate({
        messages: [{ role: MessageRole.User, content: prompt }],
      });
    } catch (error) {
      throw new BriefingGenerationError(date, { cause: error });
    }

    if (response.type !== 'text' || !response.text.trim()) {
      throw new BriefingGenerationError(date);
    }

    const summary = response.text.trim();
    await this.obsidian.writeNote(
      this.briefingPath(date),
      `---\njarvis-sources: ${fingerprint}\n---\n\n${summary}\n`,
    );
    return summary;
  }

  private toPromptEvents(events: BriefingEventDto[]): BriefingEvent[] {
    return events.map(({ title, start, end, location }) => ({
      title: title || UNTITLED,
      time:
        start && end
          ? `${this.formatTime(start)}–${this.formatTime(end)}`
          : 'all day',
      location,
    }));
  }

  private toPromptTasks(tasks: BriefingTaskDto[]): BriefingTask[] {
    return tasks
      .filter((task) => !task.completed)
      .map(({ title, due, start, end, overdue }) => ({
        title: title || UNTITLED,
        time: start
          ? end
            ? `${this.formatTime(start)}–${this.formatTime(end)}`
            : this.formatTime(start)
          : undefined,
        overdueSince: overdue ? due : undefined,
      }));
  }

  private async collectDailyNote(date: string): Promise<string | null> {
    const { dailyNotesFolder } = this.config.briefing;
    try {
      return await this.obsidian.findNote(`${dailyNotesFolder}/${date}.md`);
    } catch (error) {
      this.logger.warn(`Skipping daily note: ${String(error)}`);
      return null;
    }
  }

  private async collectQuizResults(): Promise<BriefingQuizResult[]> {
    const since = new Date();
    since.setDate(since.getDate() - QUIZ_LOOKBACK_DAYS);

    try {
      const quizzes = await this.prisma.quiz.findMany({
        where: { attempts: { some: { createdAt: { gte: since } } } },
        select: {
          title: true,
          attempts: {
            orderBy: { createdAt: 'desc' },
            take: 1,
            select: {
              createdAt: true,
              answers: { select: { isCorrect: true } },
            },
          },
        },
      });

      return quizzes
        .flatMap(({ title, attempts: [latest] }) =>
          latest?.answers.length
            ? [
                {
                  quizTitle: title,
                  correct: latest.answers.filter((answer) => answer.isCorrect)
                    .length,
                  total: latest.answers.length,
                  takenAt: this.formatDate(latest.createdAt),
                },
              ]
            : [],
        )
        .sort((a, b) => a.correct / a.total - b.correct / b.total)
        .slice(0, QUIZ_LIMIT);
    } catch (error) {
      this.logger.warn(`Skipping quiz results: ${String(error)}`);
      return [];
    }
  }

  private briefingPath(date: string): string {
    return `${this.config.briefing.briefingsFolder}/${date}.md`;
  }

  private formatDate(date: Date): string {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: this.config.briefing.timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(date);
  }

  private formatTime(iso: string): string {
    return new Intl.DateTimeFormat('hr-HR', {
      timeZone: this.config.briefing.timeZone,
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).format(new Date(iso));
  }

  private nextDate(date: string): string {
    return new Date(Date.parse(date) + DAY_MS).toISOString().slice(0, 10);
  }

  private startOfDay(date: string): Date {
    const utcMidnight = new Date(`${date}T00:00:00Z`);
    return new Date(utcMidnight.getTime() - this.utcOffsetMs(utcMidnight));
  }

  private utcOffsetMs(at: Date): number {
    const offset = new Intl.DateTimeFormat('en-US', {
      timeZone: this.config.briefing.timeZone,
      timeZoneName: 'longOffset',
    })
      .formatToParts(at)
      .find((part) => part.type === 'timeZoneName')?.value;

    const match = /GMT([+-])(\d{2}):(\d{2})/.exec(offset ?? '');
    if (!match) {
      return 0;
    }
    const minutes = Number(match[2]) * 60 + Number(match[3]);
    return (match[1] === '-' ? -minutes : minutes) * 60_000;
  }

  private assertDate(date: string): void {
    if (!DATE_PATTERN.test(date) || Number.isNaN(Date.parse(date))) {
      throw new BadRequestException(`Invalid date "${date}", expected YYYY-MM-DD`);
    }
  }
}
