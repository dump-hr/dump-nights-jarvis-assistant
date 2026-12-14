import { type FunctionCall, GoogleGenAI } from '@google/genai';
import { StreamEventType } from '@jarvis/dto';
import { randomUUID } from 'node:crypto';
import {
  type AIResponse,
  type Message,
  MessageRole,
  type ToolCall,
} from '../types';
import type {
  AIProviderClient,
  AIStreamEvent,
  GenerateJsonOptions,
  GenerateOptions,
  WithModel,
} from './provider';

export class GeminiProvider implements AIProviderClient {
  private readonly ai: GoogleGenAI;

  constructor(apiKey: string) {
    this.ai = new GoogleGenAI({ apiKey });
  }

  async generate(options: WithModel<GenerateOptions>): Promise<AIResponse> {
    try {
      const response = await this.ai.models.generateContent({
        model: options.model,
        contents: toGeminiContents(options.messages),
        config: this.toConfig(options),
      });

      const parts = response.candidates?.[0]?.content?.parts ?? [];

      const toolCalls = parts.flatMap(({ functionCall, thoughtSignature }) =>
        functionCall ? [toToolCall(functionCall, thoughtSignature)] : [],
      );

      if (toolCalls.length) {
        return { type: 'tool_calls', toolCalls };
      }

      return { type: 'text', text: response.text ?? '' };
    } catch (error) {
      throw new Error('Failed to generate AI response', { cause: error });
    }
  }

  private toConfig(options: GenerateOptions) {
    return {
      systemInstruction: options.systemPrompt,
      tools: options.tools?.length
        ? [
            {
              functionDeclarations: options.tools.map((tool) => ({
                name: tool.name,
                description: tool.description,
                parametersJsonSchema: tool.parameters,
              })),
            },
          ]
        : undefined,
    };
  }

  async *generateStream(
    options: WithModel<GenerateOptions>,
  ): AsyncGenerator<AIStreamEvent> {
    try {
      const stream = await this.ai.models.generateContentStream({
        model: options.model,
        contents: toGeminiContents(options.messages),
        config: this.toConfig(options),
      });

      let text = '';
      const toolCalls: ToolCall[] = [];

      for await (const chunk of stream) {
        for (const part of chunk.candidates?.[0]?.content?.parts ?? []) {
          if (part.functionCall) {
            toolCalls.push(
              toToolCall(part.functionCall, part.thoughtSignature),
            );
          } else if (part.text && !part.thought) {
            text += part.text;
            yield { type: StreamEventType.Text, text: part.text };
          }
        }
      }

      yield {
        type: StreamEventType.Done,
        response: toolCalls.length
          ? { type: 'tool_calls', toolCalls }
          : { type: 'text', text },
      };
    } catch (error) {
      throw new Error('Failed to generate AI response', { cause: error });
    }
  }

  async generateJson<T>(options: WithModel<GenerateJsonOptions>): Promise<T> {
    try {
      const response = await this.ai.models.generateContent({
        model: options.model,
        contents: toGeminiContents(options.messages),
        config: {
          systemInstruction: options.systemPrompt,
          responseMimeType: 'application/json',
          responseJsonSchema: options.schema,
        },
      });

      const text = response.text;
      if (!text) {
        throw new Error('No text returned from AI response');
      }

      return JSON.parse(text) as T;
    } catch (error) {
      throw new Error('Failed to generate structured AI response', {
        cause: error,
      });
    }
  }
}

function toToolCall(
  functionCall: FunctionCall,
  thoughtSignature?: string,
): ToolCall {
  return {
    id: functionCall.id ?? randomUUID(),
    name: functionCall.name ?? '',
    args: functionCall.args ?? {},
    thoughtSignature,
  };
}

function toGeminiContents(messages: Message[]) {
  return messages.map((message) => {
    switch (message.role) {
      case MessageRole.User:
        return { role: 'user', parts: [{ text: message.content }] };
      case MessageRole.Assistant:
        return {
          role: 'model',
          parts: [
            ...(message.content ? [{ text: message.content }] : []),
            ...(message.toolCalls ?? []).map(
              ({ thoughtSignature, ...call }) => ({
                functionCall: call,
                thoughtSignature,
              }),
            ),
          ],
        };
      case MessageRole.Tool:
        return {
          role: 'user',
          parts: [
            {
              functionResponse: {
                id: message.id,
                name: message.name,
                response: { result: message.result },
              },
            },
          ],
        };
    }
  });
}
