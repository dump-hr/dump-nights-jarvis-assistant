import { GeminiModel } from './gemini.dto';

export enum AIProvider {
  Gemini = 'gemini',
  Anthropic = 'anthropic',
}

export enum ClaudeModel {
  Opus55 = 'claude-opus-5-5',
  Sonnet55 = 'claude-sonnet-5-5',
  Haiku55 = 'claude-haiku-5-5',
}

export type ChatModel = GeminiModel | ClaudeModel;

export const CHAT_MODELS: ChatModel[] = [
  ...Object.values(GeminiModel),
  ...Object.values(ClaudeModel),
];

export interface ModelOptionDto {
  id: ChatModel;
  label: string;
  provider: AIProvider;
}

export interface ModelsResponseDto {
  models: ModelOptionDto[];
  defaultModel: ChatModel;
}
