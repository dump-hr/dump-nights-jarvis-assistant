export enum MessageRole {
  User = 'user',
  Assistant = 'assistant',
  Tool = 'tool',
}

export interface ToolCall {
  id: string;
  name: string;
  args: Record<string, unknown>;
  thoughtSignature?: string;
}

export type Message =
  | { role: MessageRole.User; content: string }
  | {
      role: MessageRole.Assistant;
      content?: string;
      toolCalls?: ToolCall[];
      anthropicContent?: unknown[];
    }
  | { role: MessageRole.Tool; id: string; name: string; result: unknown };

export type AIResponse = (
  | { type: 'text'; text: string }
  | { type: 'tool_calls'; toolCalls: ToolCall[] }
) & {
  anthropicContent?: unknown[];
};
