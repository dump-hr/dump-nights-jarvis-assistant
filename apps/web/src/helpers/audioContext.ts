let context: AudioContext | null = null;

export const getAudioContext = () => (context ??= new AudioContext());
