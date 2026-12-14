import { BriefingDto } from '@jarvis/dto';
import {
  ObsidianNotConfiguredError,
  ObsidianUnavailableError,
} from '@jarvis/memory';
import { Controller, Get, Logger, Param } from '@nestjs/common';
import { BriefingGenerationError, BriefingService } from './briefing.service';

@Controller('briefing')
export class BriefingController {
  private readonly logger = new Logger(BriefingController.name);

  constructor(private readonly briefingService: BriefingService) {}

  @Get()
  getToday(): Promise<BriefingDto> {
    return this.get(this.briefingService.today());
  }

  @Get(':date')
  async get(@Param('date') date: string): Promise<BriefingDto> {
    const sources = await this.briefingService.getSources(date);
    const summaryResult = await this.briefingService
      .getOrCreate(date, sources)
      .then(
        (content) => ({ summary: content }),
        (error: unknown) => ({
          summary: null,
          summaryError: this.toSummaryError(error),
        }),
      );

    return {
      date,
      events: sources.events,
      tasks: sources.tasks,
      ...summaryResult,
    };
  }

  private toSummaryError(error: unknown): string {
    if (error instanceof ObsidianNotConfiguredError) {
      return 'The summary is disabled because Obsidian is not configured. Set OBSIDIAN_URL and OBSIDIAN_API_KEY.';
    }
    if (error instanceof ObsidianUnavailableError) {
      return 'Obsidian is not running. Open Obsidian with the Local REST API plugin enabled and try again.';
    }
    if (error instanceof BriefingGenerationError) {
      return 'The summary could not be generated right now. Try again in a moment.';
    }
    this.logger.error('Briefing summary failed', error);
    return 'Something went wrong while preparing the summary.';
  }
}
