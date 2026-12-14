import { AIService } from '@jarvis/ai';
import {
  type ChatModel,
  type GeminiTtsModel,
  type GeminiVoice,
  Persona,
} from '@jarvis/dto';
import {
  EmptyRecordingError,
  MAX_DURATION_SECONDS,
  type PcmChunk,
  RecordingTooLongError,
  SpeechToTextService,
  TextToSpeechService,
  UnsupportedAudioFormatError,
  toSpeakableText,
} from '@jarvis/voice';
import {
  Injectable,
  Logger,
  PayloadTooLargeException,
  UnprocessableEntityException,
  UnsupportedMediaTypeException,
} from '@nestjs/common';
import { AgentService } from '../agent/agent.service';
import { UploadedDocumentDto } from '../documents/dto/uploaded-document.dto';
import { UploadedAudioDto } from './dto/uploaded-audio.dto';

const ULTRON_DELIVERY =
  'Voice: Ultron, a superior and menacing artificial intelligence. Style: low, calm and velvety, dripping with dry contempt and theatrical amusement. Pace: unhurried, with slight pauses before the insults and a cold smile in the tone.';

const deliveryFor = (persona?: Persona) =>
  persona === Persona.Ultron ? ULTRON_DELIVERY : undefined;

interface VoiceChatOptions {
  conversationId?: string;
  model?: ChatModel;
  voice?: GeminiVoice;
  ttsModel?: GeminiTtsModel;
  attachment?: UploadedDocumentDto;
}

const ALLOWED_MIME_TYPES = new Set([
  'audio/webm',
  'audio/ogg',
  'audio/wav',
  'audio/x-wav',
  'audio/wave',
  'audio/mpeg',
  'audio/mp4',
  'audio/x-m4a',
  'audio/aac',
]);

const UNSUPPORTED_FORMAT_MESSAGE =
  'Unsupported audio format. Use WebM, Ogg, WAV, MP3 or MP4/M4A.';

export interface VoiceChatResult {
  conversationId: string;
  transcript: string;
  answer: string;
  quizId?: string;
  audio: Buffer;
}

@Injectable()
export class VoiceService {
  private readonly logger = new Logger(VoiceService.name);

  constructor(
    private readonly stt: SpeechToTextService,
    private readonly tts: TextToSpeechService,
    private readonly agent: AgentService,
    private readonly ai: AIService,
  ) {}

  async chat(
    file: UploadedAudioDto,
    {
      conversationId,
      model,
      voice,
      ttsModel,
      attachment,
    }: VoiceChatOptions = {},
  ): Promise<VoiceChatResult> {
    this.ai.assertModelAvailable(model);
    const transcript = await this.transcribe(file);
    const {
      conversationId: id,
      answer,
      quizId,
    } = await this.agent.chat(
      { conversationId, message: transcript, model },
      attachment,
    );
    const audio = await this.speak(answer, voice, ttsModel);

    return { conversationId: id, transcript, answer, quizId, audio };
  }

  async transcribe(file: UploadedAudioDto): Promise<string> {
    const mimeType = file.mimetype.split(';')[0].trim().toLowerCase();
    if (!ALLOWED_MIME_TYPES.has(mimeType)) {
      this.logger.warn(
        `Rejected audio: mimetype "${file.mimetype}", ${file.size} bytes`,
      );
      throw new UnsupportedMediaTypeException(UNSUPPORTED_FORMAT_MESSAGE);
    }

    try {
      return await this.stt.transcribe(file.buffer);
    } catch (error) {
      if (error instanceof UnsupportedAudioFormatError) {
        this.logger.warn(
          `Unsupported audio: mimetype "${file.mimetype}", ${file.size} bytes, cause: ${String(error.cause ?? error.message)}`,
        );
        throw new UnsupportedMediaTypeException(UNSUPPORTED_FORMAT_MESSAGE);
      }
      if (error instanceof EmptyRecordingError) {
        throw new UnprocessableEntityException(
          'Recording is empty or contains no speech.',
        );
      }
      if (error instanceof RecordingTooLongError) {
        throw new PayloadTooLargeException(
          `Recording is too long. The maximum is ${MAX_DURATION_SECONDS} seconds.`,
        );
      }
      throw error;
    }
  }

  async speak(
    text: string,
    voice?: GeminiVoice,
    ttsModel?: GeminiTtsModel,
    persona?: Persona,
  ): Promise<Buffer> {
    this.assertSpeakable(text);
    return this.tts.synthesize(text, voice, ttsModel, deliveryFor(persona));
  }

  speakStream(
    text: string,
    voice?: GeminiVoice,
    ttsModel?: GeminiTtsModel,
    persona?: Persona,
  ): AsyncGenerator<PcmChunk> {
    this.assertSpeakable(text);
    return this.tts.synthesizeStream(
      text,
      voice,
      ttsModel,
      deliveryFor(persona),
    );
  }

  private assertSpeakable(text: string): void {
    if (!toSpeakableText(text)) {
      throw new UnprocessableEntityException(
        'Text contains nothing that can be spoken.',
      );
    }
  }
}
