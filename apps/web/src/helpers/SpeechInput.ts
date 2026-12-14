export enum SpeechInput {
  BrowserCroatian = 'browser-hr-HR',
  BrowserEnglish = 'browser-en-US',
  Gemini = 'gemini',
}

export const SpeechInputLabels: Record<SpeechInput, string> = {
  [SpeechInput.BrowserCroatian]: 'Browser · Croatian',
  [SpeechInput.BrowserEnglish]: 'Browser · English',
  [SpeechInput.Gemini]: 'Gemini (detects Croatian or English)',
};

export const toRecognitionLanguage = (input: SpeechInput) => {
  if (input === SpeechInput.BrowserCroatian) return 'hr-HR';
  if (input === SpeechInput.BrowserEnglish) return 'en-US';
  return undefined;
};

interface RecognitionAlternative {
  transcript: string;
}

interface RecognitionResult {
  isFinal: boolean;
  0: RecognitionAlternative;
}

interface RecognitionResultEvent {
  results: ArrayLike<RecognitionResult>;
}

interface RecognitionErrorEvent {
  error: string;
}

interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: RecognitionResultEvent) => void) | null;
  onerror: ((event: RecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

type RecognitionConstructor = new () => Recognition;

export const getRecognitionConstructor = () => {
  if (typeof window === 'undefined') return undefined;
  const speechWindow = window as unknown as {
    SpeechRecognition?: RecognitionConstructor;
    webkitSpeechRecognition?: RecognitionConstructor;
  };
  return (
    speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition
  );
};

const isBrave = () => typeof navigator !== 'undefined' && 'brave' in navigator;

export const isSpeechRecognitionSupported = () =>
  getRecognitionConstructor() !== undefined && !isBrave();

let recognitionUnavailable = false;

export const isSpeechRecognitionAvailable = () =>
  isSpeechRecognitionSupported() && !recognitionUnavailable;

export const markSpeechRecognitionUnavailable = () => {
  recognitionUnavailable = true;
};

const UNAVAILABLE_ERRORS = new Set([
  'network',
  'service-not-allowed',
  'language-not-supported',
]);

export const isUnavailableRecognitionError = (error: string) =>
  UNAVAILABLE_ERRORS.has(error);

export const DEFAULT_SPEECH_INPUT = isSpeechRecognitionSupported()
  ? SpeechInput.BrowserCroatian
  : SpeechInput.Gemini;

const QUIET_ERRORS = new Set(['no-speech', 'aborted']);

export const isQuietRecognitionError = (error: string) =>
  QUIET_ERRORS.has(error);

export const toRecognitionErrorMessage = (error: string) => {
  switch (error) {
    case 'not-allowed':
      return 'Microphone access was denied';
    case 'audio-capture':
      return 'No microphone was found';
    default:
      return `Speech recognition failed (${error})`;
  }
};
