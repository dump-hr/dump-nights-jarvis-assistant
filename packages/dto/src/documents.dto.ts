export const MAX_FILE_SIZE = 10 * 1024 * 1024;

export interface UploadDocumentResponseDto {
  documentId: string;
  path: string;
}

export interface VaultSyncErrorDto {
  path: string;
  error: string;
}

export interface VaultSyncReportDto {
  notes: number;
  indexed: number;
  unchanged: number;
  skipped: number;
  failed: number;
  errors: VaultSyncErrorDto[];
  missing: number;
  durationMs: number;
}

export interface VaultSyncStatusDto {
  running: boolean;
  done: number;
  total: number;
  pausedUntil: Date | null;
  lastReport: VaultSyncReportDto | null;
  lastError: string | null;
  finishedAt: Date | null;
}
