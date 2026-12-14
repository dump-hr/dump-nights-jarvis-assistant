import { MAX_FILE_SIZE, TranscribeResponseDto } from '@jarvis/dto';
import {
  BadRequestException,
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Logger,
  ParseFilePipe,
  Post,
  Res,
  StreamableFile,
  UploadedFile,
  UnprocessableEntityException,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import {
  FileFieldsInterceptor,
  FileInterceptor,
} from '@nestjs/platform-express';
import { RawResponse } from '../common/decorators';
import { UploadedDocumentDto } from '../documents/dto/uploaded-document.dto';
import { UploadedAudioDto } from './dto/uploaded-audio.dto';
import {
  SpeakRequestBody,
  VoiceChatRequestBody,
} from './dto/voice-request.dto';
import { VoiceService } from './voice.service';

const AudioUpload = () =>
  UseInterceptors(
    FileInterceptor('audio', { limits: { fileSize: MAX_FILE_SIZE } }),
  );

const VoiceChatUpload = () =>
  UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'audio', maxCount: 1 },
        { name: 'file', maxCount: 1 },
      ],
      { limits: { fileSize: MAX_FILE_SIZE } },
    ),
  );

interface VoiceChatFiles {
  audio?: UploadedAudioDto[];
  file?: UploadedDocumentDto[];
}

const RequiredFile = () =>
  UploadedFile(new ParseFilePipe({ fileIsRequired: true }));

interface AudioStreamResponse {
  status(code: number): unknown;
  setHeader(name: string, value: string): unknown;
  flushHeaders(): void;
  write(chunk: Buffer): unknown;
  end(): void;
  on(event: 'close', listener: () => void): unknown;
}

interface HeaderWriter {
  setHeader(name: string, value: string): unknown;
}

@Controller('voice')
export class VoiceController {
  private readonly logger = new Logger(VoiceController.name);

  constructor(private readonly voice: VoiceService) {}

  @Post('transcribe')
  @HttpCode(HttpStatus.OK)
  @AudioUpload()
  async transcribe(
    @RequiredFile() file: UploadedAudioDto,
  ): Promise<TranscribeResponseDto> {
    return { text: await this.voice.transcribe(file) };
  }

  @Post('speak')
  @RawResponse()
  @HttpCode(HttpStatus.OK)
  async speak(
    @Body() { text, voice, ttsModel, persona }: SpeakRequestBody,
  ): Promise<StreamableFile> {
    const audio = await this.voice.speak(text, voice, ttsModel, persona);
    return new StreamableFile(audio, { type: 'audio/wav' });
  }

  @Post('speak/stream')
  @RawResponse()
  async speakStream(
    @Body() { text, voice, ttsModel, persona }: SpeakRequestBody,
    @Res() res: AudioStreamResponse,
  ): Promise<void> {
    const chunks = this.voice.speakStream(text, voice, ttsModel, persona);
    let closed = false;
    res.on('close', () => {
      closed = true;
    });

    const first = await chunks.next();
    if (first.done) {
      throw new UnprocessableEntityException('No audio was generated.');
    }

    res.status(HttpStatus.OK);
    res.setHeader('Content-Type', 'audio/L16');
    res.setHeader('X-Sample-Rate', String(first.value.sampleRate));
    res.setHeader('Cache-Control', 'no-cache');
    res.flushHeaders();
    res.write(first.value.pcm);

    try {
      for await (const { pcm } of chunks) {
        if (closed) break;
        res.write(pcm);
      }
    } catch (error) {
      this.logger.warn(`Speech stream ended early: ${String(error)}`);
    }
    res.end();
  }

  @Post('chat')
  @RawResponse()
  @HttpCode(HttpStatus.OK)
  @VoiceChatUpload()
  async chat(
    @UploadedFiles() files: VoiceChatFiles,
    @Body() { conversationId, model, voice, ttsModel }: VoiceChatRequestBody,
    @Res({ passthrough: true }) res: HeaderWriter,
  ): Promise<StreamableFile> {
    const audio = files.audio?.[0];
    if (!audio) {
      throw new BadRequestException('Audio file is required');
    }

    const result = await this.voice.chat(audio, {
      conversationId,
      model,
      voice,
      ttsModel,
      attachment: files.file?.[0],
    });

    res.setHeader('X-Conversation-Id', result.conversationId);
    res.setHeader('X-Transcript', encodeURIComponent(result.transcript));
    res.setHeader('X-Answer', encodeURIComponent(result.answer));
    if (result.quizId) {
      res.setHeader('X-Quiz-Id', result.quizId);
    }

    return new StreamableFile(result.audio, { type: 'audio/wav' });
  }
}
