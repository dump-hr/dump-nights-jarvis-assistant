export enum StorageKey {
  ConversationId = 'jarvis-conversation-id',
  Voice = 'jarvis-voice',
  Model = 'jarvis-model',
  TtsModel = 'jarvis-tts-model',
  SpeechInput = 'jarvis-speech-input',
  Persona = 'jarvis-persona',
  UltronVoice = 'jarvis-ultron-voice',
  LateNight = 'jarvis-late-night',
}

export class AppStorage {
  static get(key: StorageKey) {
    try {
      return localStorage.getItem(key) ?? undefined;
    } catch {
      return undefined;
    }
  }

  static set(key: StorageKey, value: string) {
    try {
      localStorage.setItem(key, value);
    } catch {
    }
  }

  static remove(key: StorageKey) {
    try {
      localStorage.removeItem(key);
    } catch {
    }
  }
}
