import {
  ChatResponseDto,
  ConversationDto,
  MAX_FILE_SIZE,
  StreamEventType,
} from '@jarvis/dto';
import {
  Body,
  Controller,
  Get,
  Logger,
  MaxFileSizeValidator,
  Param,
  ParseFilePipe,
  ParseUUIDPipe,
  Post,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { UploadedDocumentDto } from '../documents/dto/uploaded-document.dto';
import { AgentService } from './agent.service';
import { ChatRequestBody } from './dto/chat-request.dto';

interface StreamResponse {
  setHeader(name: string, value: string): unknown;
  flushHeaders(): void;
  write(chunk: string): unknown;
  end(): void;
}

@Controller('agent')
export class AgentController {
  private readonly logger = new Logger(AgentController.name);

  constructor(private readonly agentService: AgentService) {}

  @Get('conversations/:id')
  getConversation(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ConversationDto> {
    return this.agentService.getConversationMessages(id);
  }

  @Post('chat')
  chat(@Body() body: ChatRequestBody): Promise<ChatResponseDto> {
    return this.agentService.chat(body);
  }

  @Post('chat/stream')
  @UseInterceptors(FileInterceptor('file'))
  async chatStream(
    @Body() body: ChatRequestBody,
    @Res() res: StreamResponse,
    @UploadedFile(
      new ParseFilePipe({
        fileIsRequired: false,
        validators: [new MaxFileSizeValidator({ maxSize: MAX_FILE_SIZE })],
      }),
    )
    file?: UploadedDocumentDto,
  ): Promise<void> {
    const events = await this.agentService.chatStream(body, file);

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.flushHeaders();

    const send = (event: string, data: unknown) =>
      res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);

    try {
      for await (const event of events) {
        send(event.type, event);
      }
    } catch (error) {
      this.logger.error(
        error instanceof Error
          ? `${error.message}: ${String(error.cause)}`
          : String(error),
      );
      send(StreamEventType.Error, {
        message: error instanceof Error ? error.message : String(error),
      });
    }

    res.end();
  }
}
