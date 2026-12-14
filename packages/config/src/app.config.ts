import { existsSync } from 'node:fs';
import path from 'node:path';

const EMBEDDING_DIMENSIONS = 768;

const ROOT_ENV_FILE = path.resolve(__dirname, '../../../.env');

export class AppConfig {
  constructor() {
    if (existsSync(ROOT_ENV_FILE)) {
      process.loadEnvFile(ROOT_ENV_FILE);
    }
  }

  get port(): number {
    return Number(process.env.PORT ?? 4000);
  }

  get database(): { url: string } {
    return { url: this.required('DATABASE_URL') };
  }

  get briefing(): {
    cron: string;
    timeZone: string;
    dailyNotesFolder: string;
    briefingsFolder: string;
  } {
    return {
      cron: process.env.BRIEFING_CRON ?? '0 7 * * *',
      timeZone: process.env.BRIEFING_TIME_ZONE ?? 'Europe/Zagreb',
      dailyNotesFolder: process.env.DAILY_NOTES_FOLDER ?? 'Daily',
      briefingsFolder: process.env.BRIEFINGS_FOLDER ?? 'Briefings',
    };
  }

  get obsidian(): { url: string; apiKey: string } | undefined {
    if (!process.env.OBSIDIAN_API_KEY) {
      return undefined;
    }
    return {
      url: this.required('OBSIDIAN_URL'),
      apiKey: this.required('OBSIDIAN_API_KEY'),
    };
  }

  get gemini(): { apiKey: string; model: string } {
    return {
      apiKey: this.required('GEMINI_API_KEY'),
      model: process.env.GEMINI_MODEL ?? 'gemini-3.5-flash-lite',
    };
  }

  get anthropic(): { apiKey: string } | undefined {
    if (!process.env.ANTHROPIC_API_KEY) {
      return undefined;
    }
    return { apiKey: this.required('ANTHROPIC_API_KEY') };
  }

  get google(): {
    clientId: string;
    clientSecret: string;
    redirectUri: string;
    refreshToken?: string;
  } {
    return {
      clientId: this.required('GOOGLE_CLIENT_ID'),
      clientSecret: this.required('GOOGLE_CLIENT_SECRET'),
      redirectUri: this.required('GOOGLE_REDIRECT_URI'),
      refreshToken: process.env.GOOGLE_REFRESH_TOKEN,
    };
  }

  get embedding(): { dimensions: number } {
    return { dimensions: EMBEDDING_DIMENSIONS };
  }

  get voice(): {
    sttModel: string;
    languages: string[];
    ttsModel: string;
    ttsVoice: string;
  } {
    return {
      sttModel: process.env.GEMINI_STT_MODEL ?? 'gemini-3.5-transcribe',
      languages: (process.env.VOICE_LANGUAGES ?? 'hr,en')
        .split(',')
        .map((code) => code.trim())
        .filter(Boolean),
      ttsModel: process.env.GEMINI_TTS_MODEL ?? 'gemini-3.8-flash-lite-tts',
      ttsVoice: process.env.GEMINI_TTS_VOICE ?? 'Kore',
    };
  }

  private required(name: string): string {
    const value = process.env[name];
    if (!value) {
      throw new Error(`Environment variable ${name} is not set`);
    }
    return value;
  }
}
