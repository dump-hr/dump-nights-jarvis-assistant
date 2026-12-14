import { GeminiTtsModel } from '@jarvis/dto';

export const GeminiTtsModelLabels: Record<GeminiTtsModel, string> = {
  [GeminiTtsModel.FlashLite38]: 'Gemini 3.8 Flash Lite TTS',
  [GeminiTtsModel.Flash38]: 'Gemini 3.8 Flash TTS',
};

export const DEFAULT_TTS_MODEL = GeminiTtsModel.Flash38;
