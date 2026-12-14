import {
  AIService,
  AgentService as CoreAgentService,
  type Message,
  MessageRole,
} from '@jarvis/ai';
import { Prisma } from '@jarvis/database';
import {
  ChatRequestDto,
  ChatResponseDto,
  ChatStreamEvent,
  ConversationDto,
  ConversationMessageDto,
  ConversationRole,
  Persona,
  StreamEventType,
} from '@jarvis/dto';
import { Injectable, NotFoundException } from '@nestjs/common';
import { DocumentsService } from '../documents/documents.service';
import { UploadedDocumentDto } from '../documents/dto/uploaded-document.dto';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AgentService {
  constructor(
    private readonly agent: CoreAgentService,
    private readonly prisma: PrismaService,
    private readonly documents: DocumentsService,
    private readonly ai: AIService,
  ) {}

  private async getConversation(conversationId?: string) {
    const conversation = conversationId
      ? await this.prisma.conversation.findUnique({
          where: { id: conversationId },
          include: { messages: { orderBy: { id: 'asc' } } },
        })
      : await this.prisma.conversation.create({
          data: {},
          include: { messages: true },
        });

    if (!conversation) {
      throw new NotFoundException(`Conversation ${conversationId} not found`);
    }

    return {
      id: conversation.id,
      history: conversation.messages.map(({ data }) => data as Message),
    };
  }

  private async saveMessages(conversationId: string, messages: Message[]) {
    await this.prisma.message.createMany({
      data: messages.map((message) => ({
        conversationId,
        data: message as Prisma.InputJsonValue,
      })),
    });
  }

  private quizIdOf(message: Message): string | undefined {
    if (message.role !== MessageRole.Tool || message.name !== 'save_quiz') {
      return undefined;
    }
    return (message.result as { quizId?: string } | null)?.quizId;
  }

  private findQuizId(messages: Message[]): string | undefined {
    let quizId: string | undefined;
    for (const message of messages) {
      quizId = this.quizIdOf(message) ?? quizId;
    }
    return quizId;
  }

  async getConversationMessages(
    conversationId: string,
  ): Promise<ConversationDto> {
    const { id, history } = await this.getConversation(conversationId);

    const messages: ConversationMessageDto[] = [];
    let quizId: string | undefined;

    for (const message of history) {
      if (message.role === MessageRole.User) {
        messages.push({ role: ConversationRole.User, text: message.content });
        quizId = undefined;
        continue;
      }

      if (message.role === MessageRole.Tool) {
        quizId = this.quizIdOf(message) ?? quizId;
        continue;
      }

      if (message.content && !message.toolCalls?.length) {
        messages.push({
          role: ConversationRole.Assistant,
          text: message.content,
          quizId,
        });
        quizId = undefined;
      }
    }

    return { conversationId: id, messages };
  }

  private async withAttachment(
    message: string,
    file?: UploadedDocumentDto,
  ): Promise<string> {
    if (!file) {
      return message;
    }

    const { path } = await this.documents.upload(file);
    return `${message}\n\n[Attached document: ${path}]`;
  }

  async chat(
    { conversationId, message, model, persona }: ChatRequestDto,
    file?: UploadedDocumentDto,
  ): Promise<ChatResponseDto> {
    this.ai.assertModelAvailable(model);
    const conversation = await this.getConversation(conversationId);

    const userMessage: Message = {
      role: MessageRole.User,
      content: await this.withAttachment(message, file),
    };
    const { answer, newMessages } = await this.agent.run(
      [...conversation.history, userMessage],
      model,
      persona,
    );

    await this.saveMessages(conversation.id, [userMessage, ...newMessages]);

    return {
      conversationId: conversation.id,
      answer,
      quizId: this.findQuizId(newMessages),
    };
  }

  async chatStream(
    { conversationId, message, model, persona }: ChatRequestDto,
    file?: UploadedDocumentDto,
  ): Promise<AsyncGenerator<ChatStreamEvent>> {
    this.ai.assertModelAvailable(model);
    const conversation = await this.getConversation(conversationId);
    const text = await this.withAttachment(message, file);

    return this.streamAnswer(
      conversation.id,
      conversation.history,
      text,
      model,
      persona,
    );
  }

  private async *streamAnswer(
    conversationId: string,
    history: Message[],
    message: string,
    model?: string,
    persona?: Persona,
  ): AsyncGenerator<ChatStreamEvent> {
    const userMessage: Message = { role: MessageRole.User, content: message };

    for await (const event of this.agent.runStream(
      [...history, userMessage],
      model,
      persona,
    )) {
      if (event.type !== StreamEventType.Done) {
        yield event;
        continue;
      }

      await this.saveMessages(conversationId, [
        userMessage,
        ...event.newMessages,
      ]);

      yield {
        type: StreamEventType.Done,
        conversationId,
        answer: event.answer,
        quizId: this.findQuizId(event.newMessages),
      };
    }
  }
}
