import { AppConfig } from '@jarvis/config';
import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { SchedulerRegistry } from '@nestjs/schedule';
import { CronJob } from 'cron';
import { BriefingService } from './briefing.service';

const JOB_NAME = 'daily-briefing';

@Injectable()
export class BriefingScheduler implements OnModuleInit {
  private readonly logger = new Logger(BriefingScheduler.name);

  constructor(
    private readonly briefing: BriefingService,
    private readonly registry: SchedulerRegistry,
    private readonly config: AppConfig,
  ) {}

  onModuleInit() {
    const { cron, timeZone } = this.config.briefing;

    const job = CronJob.from({
      cronTime: cron,
      timeZone,
      onTick: () => this.run(),
    });

    this.registry.addCronJob(JOB_NAME, job);
    job.start();
    this.logger.log(`Daily briefing scheduled at "${cron}" (${timeZone})`);
  }

  private async run() {
    try {
      await this.briefing.getOrCreate();
    } catch (error) {
      this.logger.error('Daily briefing failed', error);
    }
  }
}
