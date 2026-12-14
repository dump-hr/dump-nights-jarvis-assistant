import {
  CHAT_MODELS,
  type ChatModel,
  GeminiTtsModel,
  GeminiVoice,
  MAX_SPEECH_TEXT_LENGTH,
  Persona,
  type SpeakRequestDto,
  type VoiceChatRequestDto,
} from '@jarvis/dto';
import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';
import { trim } from '../../common/transforms';

export class VoiceChatRequestBody implements VoiceChatRequestDto {
  @IsOptional()
  @IsUUID()
  conversationId?: string;

  @IsOptional()
  @IsIn(CHAT_MODELS)
  model?: ChatModel;

  @IsOptional()
  @IsEnum(GeminiVoice)
  voice?: GeminiVoice;

  @IsOptional()
  @IsEnum(GeminiTtsModel)
  ttsModel?: GeminiTtsModel;
}

export class SpeakRequestBody implements SpeakRequestDto {
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(MAX_SPEECH_TEXT_LENGTH)
  text: string;

  @IsOptional()
  @IsEnum(GeminiVoice)
  voice?: GeminiVoice;

  @IsOptional()
  @IsEnum(GeminiTtsModel)
  ttsModel?: GeminiTtsModel;

  @IsOptional()
  @IsEnum(Persona)
  persona?: Persona;
}
