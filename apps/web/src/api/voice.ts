import type {
  GeminiTtsModel,
  GeminiVoice,
  Persona,
  TranscribeResponseDto,
} from '@jarvis/dto';
import { useMutation } from '@tanstack/react-query';
import { BASE_URL } from './client';
import { post } from './request';

const toAudioForm = (audio: Blob) => {
  const form = new FormData();
  form.append('audio', audio, 'recording');
  return form;
};

export const useTranscribe = () =>
  useMutation({
    mutationFn: async (audio: Blob) => {
      const { text } = await post<TranscribeResponseDto>(
        '/voice/transcribe',
        toAudioForm(audio),
      );
      return text;
    },
  });

export interface SpeechRequest {
  text: string;
  voice: GeminiVoice;
  ttsModel: GeminiTtsModel;
  persona?: Persona;
  signal?: AbortSignal;
}

export interface SpeechStream {
  stream: ReadableStream<Uint8Array>;
  sampleRate: number;
}

const DEFAULT_SAMPLE_RATE = 24_000;

export const streamSpeech = async ({
  signal,
  ...body
}: SpeechRequest): Promise<SpeechStream> => {
  const response = await fetch(`${BASE_URL}/voice/speak/stream`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  });

  if (!response.ok || !response.body) {
    const error = await response.json().catch(() => undefined);
    throw error?.message ?? 'Failed to synthesize speech';
  }

  return {
    stream: response.body,
    sampleRate:
      Number(response.headers.get('X-Sample-Rate')) || DEFAULT_SAMPLE_RATE,
  };
};
