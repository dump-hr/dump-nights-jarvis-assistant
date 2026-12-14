import type { ChatModel } from './models.dto';

export enum Persona {
  Jarvis = 'jarvis',
  Ultron = 'ultron',
}

export interface ChatRequestDto {
  conversationId?: string;
  message: string;
  model?: ChatModel;
  persona?: Persona;
}

export interface ChatResponseDto {
  conversationId: string;
  answer: string;
  quizId?: string;
}

export enum ConversationRole {
  User = 'user',
  Assistant = 'assistant',
}

export interface ConversationMessageDto {
  role: ConversationRole;
  text: string;
  quizId?: string;
}

export interface ConversationDto {
  conversationId: string;
  messages: ConversationMessageDto[];
}

export enum StreamEventType {
  Text = 'text',
  ToolCall = 'tool_call',
  Done = 'done',
  Error = 'error',
}

export type ChatStreamEvent =
  | { type: StreamEventType.Text; text: string }
  | { type: StreamEventType.ToolCall; name: string }
  | ({ type: StreamEventType.Done } & ChatResponseDto)
  | { type: StreamEventType.Error; message: string };
