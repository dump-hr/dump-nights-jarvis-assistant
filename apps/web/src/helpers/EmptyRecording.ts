const EMPTY_RECORDING_MESSAGE = 'Recording is empty or contains no speech.';

export const EMPTY_RECORDING_REPLY = "I didn't hear anything. Try again.";

export const isEmptyRecording = (error: unknown) =>
  error === EMPTY_RECORDING_MESSAGE;
