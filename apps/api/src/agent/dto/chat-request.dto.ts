import {
  CHAT_MODELS,
  type ChatModel,
  type ChatRequestDto,
  Persona,
} from '@jarvis/dto';
import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
} from 'class-validator';
import { trim } from '../../common/transforms';

export class ChatRequestBody implements ChatRequestDto {
  @IsOptional()
  @IsUUID()
  conversationId?: string;

  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  message: string;

  @IsOptional()
  @IsIn(CHAT_MODELS)
  model?: ChatModel;

  @IsOptional()
  @IsEnum(Persona)
  persona?: Persona;
}
