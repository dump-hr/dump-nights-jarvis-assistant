import { type Persona, StreamEventType } from '@jarvis/dto';
import type { Tool, ToolDefinition } from '@jarvis/tools';
import type { AIService } from './ai.service';
import {
  type AIResponse,
  type Message,
  MessageRole,
  type ToolCall,
} from './types';

const DEFAULT_MAX_ITERATIONS = 5;
const MAX_ITERATIONS_ANSWER = 'Agent reached the maximum number of iterations.';

export interface AgentConfig {
  ai: AIService;
  tools: Tool[];
  systemPrompt?: string | ((persona?: Persona) => string);
  maxIterations?: number;
}

export interface AgentResult {
  answer: string;
  newMessages: Message[];
}

export type AgentStreamEvent =
  | { type: StreamEventType.Text; text: string }
  | { type: StreamEventType.ToolCall; name: string }
  | ({ type: StreamEventType.Done } & AgentResult);

export class AgentService {
  private readonly ai: AIService;
  private readonly tools: Map<string, Tool>;
  private readonly systemPrompt?: string | ((persona?: Persona) => string);
  private readonly maxIterations: number;
  private readonly definitions: ToolDefinition[];

  constructor(config: AgentConfig) {
    this.ai = config.ai;
    this.tools = new Map(
      config.tools.map((tool) => [tool.definition.name, tool]),
    );
    this.systemPrompt = config.systemPrompt;
    this.maxIterations = config.maxIterations ?? DEFAULT_MAX_ITERATIONS;
    this.definitions = config.tools.map((tool) => tool.definition);
  }

  private resolveSystemPrompt(persona?: Persona): string | undefined {
    return typeof this.systemPrompt === 'function'
      ? this.systemPrompt(persona)
      : this.systemPrompt;
  }

  async *runStream(
    history: Message[],
    model?: string,
    persona?: Persona,
  ): AsyncGenerator<AgentStreamEvent> {
    const messages = [...history];
    const systemPrompt = this.resolveSystemPrompt(persona);

    for (let i = 0; i < this.maxIterations; i++) {
      let response: AIResponse | undefined;

      for await (const event of this.ai.generateStream({
        messages,
        model,
        systemPrompt,
        tools: this.definitions,
      })) {
        if (event.type === StreamEventType.Text) {
          yield event;
        } else {
          response = event.response;
        }
      }

      if (!response) {
        throw new Error('No response returned from AI');
      }

      if (response.type === 'text') {
        messages.push({
          role: MessageRole.Assistant,
          content: response.text,
          anthropicContent: response.anthropicContent,
        });
        yield {
          type: StreamEventType.Done,
          answer: response.text,
          newMessages: messages.slice(history.length),
        };
        return;
      }

      messages.push({
        role: MessageRole.Assistant,
        toolCalls: response.toolCalls,
        anthropicContent: response.anthropicContent,
      });

      for (const call of response.toolCalls) {
        yield { type: StreamEventType.ToolCall, name: call.name };
      }

      const results = await Promise.all(
        response.toolCalls.map((call) => this.executeTool(call)),
      );
      messages.push(...results);
    }

    messages.push({
      role: MessageRole.Assistant,
      content: MAX_ITERATIONS_ANSWER,
    });

    yield {
      type: StreamEventType.Done,
      answer: MAX_ITERATIONS_ANSWER,
      newMessages: messages.slice(history.length),
    };
  }

  async run(
    history: Message[],
    model?: string,
    persona?: Persona,
  ): Promise<AgentResult> {
    const messages = [...history];
    const systemPrompt = this.resolveSystemPrompt(persona);

    for (let i = 0; i < this.maxIterations; i++) {
      const response = await this.ai.generate({
        messages,
        model,
        systemPrompt,
        tools: this.definitions,
      });

      if (response.type === 'text') {
        messages.push({
          role: MessageRole.Assistant,
          content: response.text,
          anthropicContent: response.anthropicContent,
        });
        return {
          answer: response.text,
          newMessages: messages.slice(history.length),
        };
      }

      messages.push({
        role: MessageRole.Assistant,
        toolCalls: response.toolCalls,
        anthropicContent: response.anthropicContent,
      });

      const results = await Promise.all(
        response.toolCalls.map((call) => this.executeTool(call)),
      );
      messages.push(...results);
    }

    messages.push({
      role: MessageRole.Assistant,
      content: MAX_ITERATIONS_ANSWER,
    });

    return {
      answer: MAX_ITERATIONS_ANSWER,
      newMessages: messages.slice(history.length),
    };
  }

  private async executeTool(call: ToolCall): Promise<Message> {
    const toolMessage = (result: unknown): Message => ({
      role: MessageRole.Tool,
      id: call.id,
      name: call.name,
      result,
    });

    try {
      const tool = this.tools.get(call.name);
      if (!tool) {
        throw new Error(`Unknown tool: ${call.name}`);
      }
      const result = await tool.execute(call.args);
      return toolMessage(result);
    } catch (error) {
      return toolMessage({
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }
}
