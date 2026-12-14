import { GoogleGenAI } from '@google/genai';
import {
  SAMPLE_RATE,
  decodeToPcm,
  detectAudioFormat,
  encodeWav,
  isSilent,
} from './audio-decoder';
import {
  EmptyRecordingError,
  RecordingTooLongError,
  UnsupportedAudioFormatError,
} from './errors';

export interface SpeechToTextConfig {
  apiKey: string;
  model: string;
  languages?: string[];
}

const MIN_DURATION_SECONDS = 0.3;
export const MAX_DURATION_SECONDS = 120;

export class SpeechToTextService {
  private readonly ai: GoogleGenAI;
  private readonly model: string;
  private readonly languages?: string[];

  constructor(config: SpeechToTextConfig) {
    if (!config.apiKey) {
      throw new Error('Gemini apiKey is not set');
    }
    if (!config.model) {
      throw new Error('Speech-to-text model is not set');
    }
    this.ai = new GoogleGenAI({ apiKey: config.apiKey, apiVersion: 'v1beta' });
    this.model = config.model;
    this.languages = config.languages?.length ? config.languages : undefined;
  }

  async transcribe(audioBuffer: Buffer): Promise<string> {
    if (!audioBuffer.length) {
      throw new EmptyRecordingError();
    }
    if (!detectAudioFormat(audioBuffer)) {
      throw new UnsupportedAudioFormatError();
    }

    const samples = await decodeToPcm(audioBuffer);
    const duration = samples.length / SAMPLE_RATE;

    if (duration < MIN_DURATION_SECONDS || isSilent(samples)) {
      throw new EmptyRecordingError();
    }
    if (duration > MAX_DURATION_SECONDS) {
      throw new RecordingTooLongError(MAX_DURATION_SECONDS);
    }

    let text: string;
    try {
      const interaction = await this.ai.interactions.create({
        model: this.model,
        input: [
          {
            type: 'audio',
            mime_type: 'audio/wav',
            data: encodeWav(samples, SAMPLE_RATE).toString('base64'),
          },
        ],
        generation_config: {
          transcription_config: { language_codes: this.languages },
        },
        store: false,
      });
      text = (interaction.output_text ?? '').trim();
    } catch (error) {
      throw new Error('Failed to transcribe audio', { cause: error });
    }

    if (!text) {
      throw new EmptyRecordingError();
    }
    return text;
  }
}
