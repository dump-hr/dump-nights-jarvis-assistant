import { VectorStoreService } from '@jarvis/database';
import { VaultSyncReportDto, VaultSyncStatusDto } from '@jarvis/dto';
import {
  EmbeddingRateLimitError,
  EmbeddingsService,
  ObsidianService,
} from '@jarvis/memory';
import {
  Injectable,
  Logger,
  OnApplicationBootstrap,
  ServiceUnavailableException,
} from '@nestjs/common';

const CONCURRENCY = 4;
const MAX_RATE_LIMIT_RETRIES = 5;
const MAX_RATE_LIMIT_WAIT_MS = 2 * 60_000;
const MAX_REPORTED_ERRORS = 20;
const MAX_ERROR_LENGTH = 300;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const errorMessage = (error: unknown): string => {
  if (!(error instanceof Error)) return String(error);
  const message = error.cause
    ? `${error.message}: ${errorMessage(error.cause)}`
    : error.message;
  return message.length > MAX_ERROR_LENGTH
    ? `${message.slice(0, MAX_ERROR_LENGTH)}...`
    : message;
};

@Injectable()
export class VaultIndexService implements OnApplicationBootstrap {
  private readonly logger = new Logger(VaultIndexService.name);
  private running?: Promise<VaultSyncReportDto>;
  private pausedUntil = 0;
  private done = 0;
  private total = 0;
  private lastReport: VaultSyncReportDto | null = null;
  private lastError: string | null = null;
  private finishedAt: Date | null = null;

  constructor(
    private readonly obsidian: ObsidianService,
    private readonly embeddings: EmbeddingsService,
    private readonly vectorStore: VectorStoreService,
  ) {}

  onApplicationBootstrap() {
    if (this.obsidian.isConfigured) this.start();
  }

  status(): VaultSyncStatusDto {
    return {
      running: this.running !== undefined,
      done: this.done,
      total: this.total,
      pausedUntil:
        this.pausedUntil > Date.now() ? new Date(this.pausedUntil) : null,
      lastReport: this.lastReport,
      lastError: this.lastError,
      finishedAt: this.finishedAt,
    };
  }

  start(): VaultSyncStatusDto {
    if (!this.obsidian.isConfigured) {
      throw new ServiceUnavailableException(
        'Obsidian is not configured. Set OBSIDIAN_URL and OBSIDIAN_API_KEY.',
      );
    }

    this.running ??= this.run()
      .then(
        (report) => {
          this.lastReport = report;
          this.lastError = null;
          this.logger.log(
            `Vault synced: ${report.notes} notes, ${report.indexed} indexed, ${report.unchanged} unchanged, ${report.failed} failed in ${report.durationMs} ms`,
          );
          return report;
        },
        (error: unknown) => {
          this.lastError = errorMessage(error);
          this.logger.warn(`Vault sync failed: ${this.lastError}`);
          throw error;
        },
      )
      .finally(() => {
        this.running = undefined;
        this.finishedAt = new Date();
      });

    this.running.catch(() => undefined);
    return this.status();
  }

  private async run(): Promise<VaultSyncReportDto> {
    const startedAt = Date.now();
    this.done = 0;
    this.total = 0;

    let paths: string[];
    try {
      paths = await this.obsidian.listNotes();
    } catch (error) {
      throw new Error(
        `Could not read the vault. Is Obsidian open with the Local REST API HTTP server enabled? ${errorMessage(error)}`,
      );
    }
    const indexed = await this.vectorStore.listIndexed();
    this.total = paths.length;

    const report: VaultSyncReportDto = {
      notes: paths.length,
      indexed: 0,
      unchanged: 0,
      skipped: 0,
      failed: 0,
      errors: [],
      missing: 0,
      durationMs: 0,
    };

    const indexNote = async (path: string) => {
      try {
        const note = await this.obsidian.readNoteWithStat(path);
        const indexedAt = indexed.get(path);

        if (indexedAt && indexedAt >= note.modifiedAt) {
          report.unchanged++;
        } else if (!note.content.trim()) {
          report.skipped++;
        } else {
          const vector = await this.embedWithRetry(note.content);
          await this.vectorStore.save(path, vector);
          report.indexed++;
        }
      } catch (error) {
        report.failed++;
        if (report.errors.length < MAX_REPORTED_ERRORS) {
          report.errors.push({ path, error: errorMessage(error) });
        }
      } finally {
        this.done++;
      }
    };

    const queue = [...paths];
    const worker = async () => {
      for (let path = queue.shift(); path !== undefined; path = queue.shift()) {
        await indexNote(path);
      }
    };
    await Promise.all(Array.from({ length: CONCURRENCY }, worker));

    const inVault = new Set(paths);
    report.missing = [...indexed.keys()].filter(
      (path) => !inVault.has(path),
    ).length;
    report.durationMs = Date.now() - startedAt;
    return report;
  }

  private async embedWithRetry(content: string): Promise<number[]> {
    for (let attempt = 0; ; attempt++) {
      const wait = this.pausedUntil - Date.now();
      if (wait > 0) await sleep(wait);

      try {
        return await this.embeddings.embed(content);
      } catch (error) {
        if (
          !(error instanceof EmbeddingRateLimitError) ||
          attempt >= MAX_RATE_LIMIT_RETRIES
        ) {
          throw error;
        }
        const until =
          Date.now() +
          Math.min(error.retryAfterMs, MAX_RATE_LIMIT_WAIT_MS) +
          1000;
        this.pausedUntil = Math.max(this.pausedUntil, until);
      }
    }
  }
}
