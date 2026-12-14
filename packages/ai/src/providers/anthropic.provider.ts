import Anthropic from '@anthropic-ai/sdk';
import { ClaudeModel, StreamEventType } from '@jarvis/dto';
import type { ToolDefinition } from '@jarvis/tools';
import { type AIResponse, type Message, MessageRole } from '../types';
import type {
  AIProviderClient,
  AIStreamEvent,
  GenerateJsonOptions,
  GenerateOptions,
  WithModel,
} from './provider';

type BetaMessage = Anthropic.Beta.Messages.BetaMessage;
type BetaMessageParam = Anthropic.Beta.Messages.BetaMessageParam;
type BetaContentBlock = Anthropic.Beta.Messages.BetaContentBlock;
type BetaContentBlockParam = Anthropic.Beta.Messages.BetaContentBlockParam;
type BetaToolUnion = Anthropic.Beta.Messages.BetaToolUnion;
type BetaToolResultBlockParam = Anthropic.Beta.Messages.BetaToolResultBlockParam;
type BetaToolUseBlock = Anthropic.Beta.Messages.BetaToolUseBlock;
type MessageParams = Anthropic.Beta.Messages.MessageCreateParamsNonStreaming;

const STREAM_MAX_TOKENS = 64000;
const MAX_TOKENS = 16000;

const FALLBACK_BETA = 'server-side-fallback-2026-07-01';

const WEB_TOOLS: BetaToolUnion[] = [
  { type: 'web_search_20260318', name: 'web_search', max_uses: 5 },
  { type: 'web_fetch_20260318', name: 'web_fetch', max_uses: 5 },
];

const MAX_PAUSE_RESUMES = 5;

const MODELS_WITH_FALLBACK = new Set<string>([
  ClaudeModel.Opus55,
  ClaudeModel.Sonnet55,
]);

export class AnthropicProvider implements AIProviderClient {
  private readonly client: Anthropic;

  constructor(apiKey: string) {
    this.client = new Anthropic({ apiKey });
  }

  async generate(options: WithModel<GenerateOptions>): Promise<AIResponse> {
    const params = this.toParams(options, MAX_TOKENS);
    const paused = new PausedTurn(params);
    let message: BetaMessage;
    try {
      do {
        message = await this.client.beta.messages.create(paused.params);
      } while (paused.shouldResume(message));
    } catch (error) {
      throw toProviderError(error);
    }
    return toResponse(paused.combine(message));
  }

  async *generateStream(
    options: WithModel<GenerateOptions>,
  ): AsyncGenerator<AIStreamEvent> {
    const params = this.toParams(options, STREAM_MAX_TOKENS);
    const paused = new PausedTurn(params);
    let message: BetaMessage;
    try {
      do {
        const stream = this.client.beta.messages.stream(paused.params);

        for await (const event of stream) {
          if (
            event.type === 'content_block_delta' &&
            event.delta.type === 'text_delta'
          ) {
            yield { type: StreamEventType.Text, text: event.delta.text };
          }
        }

        message = await stream.finalMessage();
      } while (paused.shouldResume(message));
    } catch (error) {
      throw toProviderError(error);
    }

    yield {
      type: StreamEventType.Done,
      response: toResponse(paused.combine(message)),
    };
  }

  async generateJson<T>(options: WithModel<GenerateJsonOptions>): Promise<T> {
    let message: BetaMessage;
    try {
      message = await this.client.beta.messages.create({
        ...this.toParams(
          {
            messages: options.messages,
            model: options.model,
            systemPrompt: options.systemPrompt,
          },
          MAX_TOKENS,
        ),
        output_config: {
          format: { type: 'json_schema', schema: options.schema },
        },
      });
    } catch (error) {
      throw toProviderError(error);
    }

    assertNotRefused(message);
    if (message.stop_reason === 'max_tokens') {
      throw new Error('Claude ran out of output tokens before the JSON ended');
    }

    const text = textOf(message.content);
    if (!text) {
      throw new Error('No text returned from AI response');
    }
    return JSON.parse(text) as T;
  }

  private toParams(
    options: WithModel<GenerateOptions>,
    maxTokens: number,
  ): MessageParams {
    const withFallback = MODELS_WITH_FALLBACK.has(options.model);

    return {
      model: options.model,
      max_tokens: maxTokens,
      system: options.systemPrompt,
      tools: toTools(options.tools),
      messages: toAnthropicMessages(options.messages, withFallback),
      ...(withFallback && {
        betas: [FALLBACK_BETA],
        fallbacks: 'default' as const,
      }),
    };
  }
}

class PausedTurn {
  private resumes = 0;
  private readonly segments: BetaContentBlock[] = [];

  constructor(public params: MessageParams) {}

  shouldResume(message: BetaMessage): boolean {
    if (message.stop_reason !== 'pause_turn') {
      return false;
    }
    if (this.resumes++ >= MAX_PAUSE_RESUMES) {
      throw new Error('Claude was still searching after several resumes.');
    }

    this.segments.push(...message.content);
    this.params = {
      ...this.params,
      messages: [
        ...this.params.messages,
        { role: 'assistant', content: message.content },
      ],
      ...(message.container && { container: message.container.id }),
    };
    return true;
  }

  combine(last: BetaMessage): BetaMessage {
    return this.segments.length
      ? { ...last, content: [...this.segments, ...last.content] }
      : last;
  }
}

function toTools(tools?: ToolDefinition[]): BetaToolUnion[] | undefined {
  if (!tools?.length) {
    return undefined;
  }
  return [
    ...tools.map((tool, index) => ({
      name: tool.name,
      description: tool.description,
      input_schema: tool.parameters,
      ...(index === tools.length - 1 && {
        cache_control: { type: 'ephemeral' as const },
      }),
    })),
    ...WEB_TOOLS,
  ];
}

function toToolUseId(id: string): string {
  return id.replace(/[^a-zA-Z0-9_-]/g, '_');
}

function isErrorResult(result: unknown): boolean {
  return typeof result === 'object' && result !== null && 'error' in result;
}

function toAssistantContent(
  message: Extract<Message, { role: MessageRole.Assistant }>,
  withFallback: boolean,
  keepThinking: boolean,
): BetaContentBlockParam[] {
  if (message.anthropicContent?.length) {
    const blocks = message.anthropicContent as BetaContentBlockParam[];
    return blocks.filter(
      (block) =>
        (withFallback || block.type !== 'fallback') &&
        (keepThinking ||
          (block.type !== 'thinking' && block.type !== 'redacted_thinking')),
    );
  }

  return [
    ...(message.content
      ? [{ type: 'text' as const, text: message.content }]
      : []),
    ...(message.toolCalls ?? []).map((call) => ({
      type: 'tool_use' as const,
      id: toToolUseId(call.id),
      name: call.name,
      input: call.args,
    })),
  ];
}

function toAnthropicMessages(
  messages: Message[],
  withFallback: boolean,
): BetaMessageParam[] {
  const result: BetaMessageParam[] = [];
  let toolResults: BetaToolResultBlockParam[] = [];

  const flushToolResults = () => {
    if (toolResults.length) {
      result.push({ role: 'user', content: toolResults });
      toolResults = [];
    }
  };

  const currentTurnStart = messages
    .map((message) => message.role)
    .lastIndexOf(MessageRole.User);

  for (const [index, message] of messages.entries()) {
    switch (message.role) {
      case MessageRole.Tool:
        toolResults.push({
          type: 'tool_result',
          tool_use_id: toToolUseId(message.id),
          content: JSON.stringify(message.result ?? null),
          ...(isErrorResult(message.result) && { is_error: true }),
        });
        break;
      case MessageRole.User:
        flushToolResults();
        result.push({ role: 'user', content: message.content });
        break;
      case MessageRole.Assistant: {
        flushToolResults();
        const content = toAssistantContent(
          message,
          withFallback,
          index > currentTurnStart,
        );
        if (content.length) {
          result.push({ role: 'assistant', content });
        }
        break;
      }
    }
  }

  flushToolResults();
  return result;
}

function withoutDeclinedPartial(
  content: BetaContentBlock[],
): BetaContentBlock[] {
  const boundary = content.map((block) => block.type).lastIndexOf('fallback');
  if (boundary === -1) {
    return content;
  }
  return content.filter(
    (block, index) => index >= boundary || block.type === 'text',
  );
}

function textOf(content: BetaContentBlock[]): string {
  return content
    .flatMap((block) => (block.type === 'text' ? [block.text] : []))
    .join('');
}

function assertNotRefused(message: BetaMessage): void {
  if (message.stop_reason === 'refusal') {
    const category = message.stop_details?.category;
    throw new Error(
      `Claude declined this request${category ? ` (${category})` : ''}. Rephrase it or pick another model.`,
    );
  }
}

function toResponse(message: BetaMessage): AIResponse {
  assertNotRefused(message);

  const content = withoutDeclinedPartial(message.content);
  const toolUses = content.filter(
    (block): block is BetaToolUseBlock => block.type === 'tool_use',
  );

  if (toolUses.length) {
    if (message.stop_reason === 'max_tokens') {
      throw new Error('Claude ran out of output tokens in a tool call');
    }
    return {
      type: 'tool_calls',
      toolCalls: toolUses.map((block) => ({
        id: block.id,
        name: block.name,
        args: (block.input ?? {}) as Record<string, unknown>,
      })),
      anthropicContent: content,
    };
  }

  return { type: 'text', text: textOf(content), anthropicContent: content };
}

function toProviderError(error: unknown): Error {
  if (error instanceof Anthropic.AuthenticationError) {
    return new Error('Claude rejected the API key. Check ANTHROPIC_API_KEY.', {
      cause: error,
    });
  }
  if (error instanceof Anthropic.NotFoundError) {
    return new Error('This Claude model is not available for your API key.', {
      cause: error,
    });
  }
  if (error instanceof Anthropic.RateLimitError) {
    return new Error('Claude rate limit reached. Try again in a moment.', {
      cause: error,
    });
  }
  return new Error('Failed to generate AI response', { cause: error });
}
