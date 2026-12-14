import { GoogleGenAI } from '@google/genai';

export interface EmbeddingsConfig {
  apiKey: string;
  dimensions: number;
}

const EMBEDDING_MODEL = 'gemini-embedding-001';

const MAX_INPUT_CHARS = 8000;

const DEFAULT_RETRY_AFTER_MS = 60_000;

export class EmbeddingRateLimitError extends Error {
  constructor(
    readonly retryAfterMs: number,
    options?: ErrorOptions,
  ) {
    super('Embedding rate limit exceeded', options);
    this.name = 'EmbeddingRateLimitError';
  }
}

const isRateLimit = (error: unknown) =>
  (error as { status?: unknown })?.status === 429 ||
  /RESOURCE_EXHAUSTED/.test(String((error as Error)?.message));

const retryAfterMs = (error: unknown) => {
  const match = /retry in ([\d.]+)s|"retryDelay":\s*"([\d.]+)s"/i.exec(
    String((error as Error)?.message),
  );
  const seconds = Number(match?.[1] ?? match?.[2]);
  return Number.isFinite(seconds)
    ? Math.ceil(seconds * 1000)
    : DEFAULT_RETRY_AFTER_MS;
};

export class EmbeddingsService {
  private readonly ai: GoogleGenAI;
  private readonly dimensions: number;

  constructor(config: EmbeddingsConfig) {
    if (!config.apiKey) {
      throw new Error('Gemini apiKey is not set');
    }
    this.ai = new GoogleGenAI({ apiKey: config.apiKey });
    this.dimensions = config.dimensions;
  }

  async embed(text: string): Promise<number[]> {
    if (!text.trim()) {
      throw new Error('Cannot embed empty text');
    }

    try {
      const response = await this.ai.models.embedContent({
        model: EMBEDDING_MODEL,
        contents: text.slice(0, MAX_INPUT_CHARS),
        config: { outputDimensionality: this.dimensions },
      });

      const values = response.embeddings?.[0]?.values;
      if (!values) {
        throw new Error('No embedding returned');
      }

      return values;
    } catch (error) {
      if (isRateLimit(error)) {
        throw new EmbeddingRateLimitError(retryAfterMs(error), { cause: error });
      }
      throw new Error('Failed to generate text embedding', { cause: error });
    }
  }
}
