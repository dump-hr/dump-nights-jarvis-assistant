import { GeminiVoice } from '@jarvis/dto';

export const GeminiVoiceLabels: Record<GeminiVoice, string> = {
  [GeminiVoice.Achernar]: 'Achernar (Soft)',
  [GeminiVoice.Achird]: 'Achird (Friendly)',
  [GeminiVoice.Algenib]: 'Algenib (Gravelly)',
  [GeminiVoice.Algieba]: 'Algieba (Smooth)',
  [GeminiVoice.Alnilam]: 'Alnilam (Firm)',
  [GeminiVoice.Aoede]: 'Aoede (Breezy)',
  [GeminiVoice.Autonoe]: 'Autonoe (Bright)',
  [GeminiVoice.Callirrhoe]: 'Callirrhoe (Easy-going)',
  [GeminiVoice.Charon]: 'Charon (Informative)',
  [GeminiVoice.Despina]: 'Despina (Smooth)',
  [GeminiVoice.Enceladus]: 'Enceladus (Breathy)',
  [GeminiVoice.Erinome]: 'Erinome (Clear)',
  [GeminiVoice.Fenrir]: 'Fenrir (Excitable)',
  [GeminiVoice.Gacrux]: 'Gacrux (Mature)',
  [GeminiVoice.Iapetus]: 'Iapetus (Clear)',
  [GeminiVoice.Kore]: 'Kore (Firm)',
  [GeminiVoice.Leda]: 'Leda (Youthful)',
  [GeminiVoice.Orus]: 'Orus (Firm)',
  [GeminiVoice.Puck]: 'Puck (Upbeat)',
  [GeminiVoice.Pulcherrima]: 'Pulcherrima (Forward)',
  [GeminiVoice.Rasalgethi]: 'Rasalgethi (Informative)',
  [GeminiVoice.Sadachbia]: 'Sadachbia (Lively)',
  [GeminiVoice.Sadaltager]: 'Sadaltager (Knowledgeable)',
  [GeminiVoice.Schedar]: 'Schedar (Even)',
  [GeminiVoice.Sulafat]: 'Sulafat (Warm)',
  [GeminiVoice.Umbriel]: 'Umbriel (Easy-going)',
  [GeminiVoice.Vindemiatrix]: 'Vindemiatrix (Gentle)',
  [GeminiVoice.Zephyr]: 'Zephyr (Bright)',
  [GeminiVoice.Zubenelgenubi]: 'Zubenelgenubi (Casual)',
};

export const DEFAULT_VOICE = GeminiVoice.Iapetus;

export const DEFAULT_ULTRON_VOICE = GeminiVoice.Charon;
