import type { Persona } from './chat.dto';
import type { GeminiTtsModel, GeminiVoice } from './gemini.dto';
import type { ChatModel } from './models.dto';

export const MAX_SPEECH_TEXT_LENGTH = 5000;

export interface VoiceChatRequestDto {
  conversationId?: string;
  model?: ChatModel;
  voice?: GeminiVoice;
  ttsModel?: GeminiTtsModel;
}

export interface TranscribeResponseDto {
  text: string;
}

export interface SpeakRequestDto {
  text: string;
  voice?: GeminiVoice;
  ttsModel?: GeminiTtsModel;
  persona?: Persona;
}
