import { VoiceStatus } from './VoiceStatus';

export const VoiceStatusLabels: Record<VoiceStatus, string> = {
  [VoiceStatus.Idle]: 'Message Jarvis...',
  [VoiceStatus.Recording]: 'Listening...',
  [VoiceStatus.Processing]: 'Thinking...',
  [VoiceStatus.Speaking]: 'Speaking...',
};

export const UltronStatusLabels: Record<VoiceStatus, string> = {
  [VoiceStatus.Idle]: 'Speak, human...',
  [VoiceStatus.Recording]: 'I am listening. Regrettably...',
  [VoiceStatus.Processing]: 'Computing what you could not...',
  [VoiceStatus.Speaking]: 'Enlightening you...',
};
