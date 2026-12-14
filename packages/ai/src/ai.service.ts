import {
  AIProvider,
  type ChatModel,
  ClaudeModel,
  GeminiModel,
  type ModelOptionDto,
  type ModelsResponseDto,
} from '@jarvis/dto';
import { AnthropicProvider } from './providers/anthropic.provider';
import { GeminiProvider } from './providers/gemini.provider';
import type {
  AIProviderClient,
  AIStreamEvent,
  GenerateJsonOptions,
  GenerateOptions,
} from './providers/provider';
import type { AIResponse } from './types';

export type {
  AIStreamEvent,
  GenerateJsonOptions,
  GenerateOptions,
} from './providers/provider';

export interface AIConfig {
  apiKey: string;
  model: string;
}

export interface AIServiceConfig {
  gemini: AIConfig;
  anthropic?: { apiKey: string };
}

export class ProviderUnavailableError extends Error {
  constructor(readonly model: string) {
    super(
      `Model ${model} is not available. Set ANTHROPIC_API_KEY to use Claude models.`,
    );
    this.name = 'ProviderUnavailableError';
  }
}

const GEMINI_MODEL_LABELS: Record<GeminiModel, string> = {
  [GeminiModel.FlashLite31]: 'Gemini 3.1 Flash Lite',
  [GeminiModel.FlashLite35]: 'Gemini 3.5 Flash Lite',
  [GeminiModel.Flash35]: 'Gemini 3.5 Flash',
  [GeminiModel.FlashLite36]: 'Gemini 3.6 Flash Lite',
  [GeminiModel.Flash36]: 'Gemini 3.6 Flash',
  [GeminiModel.Flash38]: 'Gemini 3.8 Flash',
};

const CLAUDE_MODEL_LABELS: Record<ClaudeModel, string> = {
  [ClaudeModel.Opus55]: 'Claude Opus 5.5',
  [ClaudeModel.Sonnet55]: 'Claude Sonnet 5.5',
  [ClaudeModel.Haiku55]: 'Claude Haiku 5.5',
};

const FALLBACK_DEFAULT_MODEL = GeminiModel.FlashLite35;

const toOptions = <T extends ChatModel>(
  labels: Record<T, string>,
  provider: AIProvider,
): ModelOptionDto[] =>
  (Object.keys(labels) as T[]).map((id) => ({
    id,
    label: labels[id],
    provider,
  }));

const isClaudeModel = (model: string) => model.startsWith('claude-');

export class AIService {
  private readonly gemini: GeminiProvider;
  private readonly anthropic?: AnthropicProvider;
  private readonly model: string;

  constructor(config: AIServiceConfig) {
    if (!config.gemini.apiKey) {
      throw new Error('Gemini apiKey is not set');
    }
    if (!config.gemini.model) {
      throw new Error('Gemini model is not set');
    }
    this.gemini = new GeminiProvider(config.gemini.apiKey);
    this.model = config.gemini.model;
    if (config.anthropic?.apiKey) {
      this.anthropic = new AnthropicProvider(config.anthropic.apiKey);
    }
  }

  assertModelAvailable(model?: string): void {
    this.provider(model ?? this.model);
  }

  listModels(): ModelsResponseDto {
    const models = [
      ...toOptions(GEMINI_MODEL_LABELS, AIProvider.Gemini),
      ...(this.anthropic
        ? toOptions(CLAUDE_MODEL_LABELS, AIProvider.Anthropic)
        : []),
    ];
    const defaultModel =
      models.find(({ id }) => id === this.model)?.id ?? FALLBACK_DEFAULT_MODEL;

    return { models, defaultModel };
  }

  async generate(options: GenerateOptions): Promise<AIResponse> {
    const model = options.model ?? this.model;
    return this.provider(model).generate({ ...options, model });
  }

  async *generateStream(
    options: GenerateOptions,
  ): AsyncGenerator<AIStreamEvent> {
    const model = options.model ?? this.model;
    yield* this.provider(model).generateStream({ ...options, model });
  }

  async generateJson<T>(options: GenerateJsonOptions): Promise<T> {
    const model = options.model ?? this.model;
    return this.provider(model).generateJson<T>({ ...options, model });
  }

  private provider(model: string): AIProviderClient {
    if (!isClaudeModel(model)) {
      return this.gemini;
    }
    if (!this.anthropic) {
      throw new ProviderUnavailableError(model);
    }
    return this.anthropic;
  }
}
