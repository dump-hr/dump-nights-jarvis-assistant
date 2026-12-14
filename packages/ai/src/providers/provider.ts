import type { StreamEventType } from '@jarvis/dto';
import type { ToolDefinition } from '@jarvis/tools';
import type { AIResponse, Message } from '../types';

export interface GenerateOptions {
  messages: Message[];
  model?: string;
  systemPrompt?: string;
  tools?: ToolDefinition[];
}

export type AIStreamEvent =
  | { type: StreamEventType.Text; text: string }
  | { type: StreamEventType.Done; response: AIResponse };

export interface GenerateJsonOptions {
  messages: Message[];
  model?: string;
  systemPrompt?: string;
  schema: Record<string, unknown>;
}

export type WithModel<T> = T & { model: string };

export interface AIProviderClient {
  generate(options: WithModel<GenerateOptions>): Promise<AIResponse>;
  generateStream(
    options: WithModel<GenerateOptions>,
  ): AsyncGenerator<AIStreamEvent>;
  generateJson<T>(options: WithModel<GenerateJsonOptions>): Promise<T>;
}
