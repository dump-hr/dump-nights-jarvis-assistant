import { GoogleGenAI } from '@google/genai';

export interface TextToSpeechConfig {
  apiKey: string;
  model: string;
  voice: string;
}

export class TextToSpeechService {
  private readonly ai: GoogleGenAI;
  private readonly model: string;
  private readonly voice: string;

  constructor(config: TextToSpeechConfig) {
    if (!config.apiKey) {
      throw new Error('Gemini apiKey is not set');
    }
    if (!config.model) {
      throw new Error('Text-to-speech model is not set');
    }
    this.ai = new GoogleGenAI({ apiKey: config.apiKey, apiVersion: 'v1beta' });
    this.model = config.model;
    this.voice = config.voice;
  }

  async synthesize(
    text: string,
    voice?: string,
    model?: string,
    style?: string,
  ): Promise<Buffer> {
    const speakable = toSpeakableText(text);
    if (!speakable) {
      throw new Error('Cannot synthesize empty text');
    }

    try {
      return await this.request(
        style ? toDirectedPrompt(style, speakable) : speakable,
        voice,
        model,
      );
    } catch (error) {
      if (style) {
        try {
          return await this.request(speakable, voice, model);
        } catch {
        }
      }
      throw new Error('Failed to synthesize speech', { cause: error });
    }
  }

  async *synthesizeStream(
    text: string,
    voice?: string,
    model?: string,
    style?: string,
  ): AsyncGenerator<PcmChunk> {
    const speakable = toSpeakableText(text);
    if (!speakable) {
      throw new Error('Cannot synthesize empty text');
    }

    let started = false;
    try {
      for await (const chunk of this.requestStream(
        style ? toDirectedPrompt(style, speakable) : speakable,
        voice,
        model,
      )) {
        started = true;
        yield chunk;
      }
    } catch (error) {
      if (started) {
        throw new Error('Speech stream interrupted', { cause: error });
      }
      if (style) {
        try {
          yield* this.requestStream(speakable, voice, model);
          return;
        } catch {
        }
      }
      throw new Error('Failed to synthesize speech', { cause: error });
    }
  }

  private async *requestStream(
    input: string,
    voice?: string,
    model?: string,
  ): AsyncGenerator<PcmChunk> {
    const stream = await this.ai.interactions.create({
      model: model ?? this.model,
      input,
      stream: true,
      response_format: { type: 'audio', mime_type: 'audio/wav' },
      generation_config: {
        speech_config: [{ voice: voice ?? this.voice }],
      },
      store: false,
    });

    let sampleRate = DEFAULT_SAMPLE_RATE;
    for await (const event of stream) {
      if (event.event_type !== 'step.delta' || event.delta.type !== 'audio') {
        continue;
      }
      if (!event.delta.data) continue;

      const chunk = toPcm(Buffer.from(event.delta.data, 'base64'));
      sampleRate = chunk.sampleRate ?? event.delta.sample_rate ?? sampleRate;
      if (chunk.pcm.length) yield { sampleRate, pcm: chunk.pcm };
    }
  }

  private async request(
    input: string,
    voice?: string,
    model?: string,
  ): Promise<Buffer> {
    const interaction = await this.ai.interactions.create({
      model: model ?? this.model,
      input,
      response_format: { type: 'audio', mime_type: 'audio/wav' },
      generation_config: {
        speech_config: [{ voice: voice ?? this.voice }],
      },
      store: false,
    });

    const data = interaction.output_audio?.data;
    if (!data) {
      throw new Error('No audio returned');
    }
    return Buffer.from(data, 'base64');
  }
}

export interface PcmChunk {
  sampleRate: number;
  pcm: Buffer;
}

const DEFAULT_SAMPLE_RATE = 24_000;

function toPcm(chunk: Buffer): { pcm: Buffer; sampleRate?: number } {
  if (chunk.length < 12 || chunk.toString('ascii', 0, 4) !== 'RIFF') {
    return { pcm: chunk };
  }
  const data = chunk.indexOf('data', 12, 'ascii');
  return {
    pcm: data === -1 ? Buffer.alloc(0) : chunk.subarray(data + 8),
    sampleRate: chunk.length >= 28 ? chunk.readUInt32LE(24) : undefined,
  };
}

function toDirectedPrompt(style: string, transcript: string): string {
  return [
    "### DIRECTOR'S NOTES",
    style,
    'Speak only the transcript below, word for word. Do not say any of these notes.',
    '',
    '#### TRANSCRIPT',
    transcript,
  ].join('\n');
}

export function toSpeakableText(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^\s{0,3}#{1,6}\s+/gm, '')
    .replace(/^\s*[-*+]\s+/gm, '')
    .replace(/^\s*>\s?/gm, '')
    .replace(/[*_`~]+/g, '')
    .replace(/[ \t]+/g, ' ')
    .trim();
}
