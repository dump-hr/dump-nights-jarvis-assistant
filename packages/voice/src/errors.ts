export class UnsupportedAudioFormatError extends Error {
  constructor(message = 'Unsupported audio format', options?: ErrorOptions) {
    super(message, options);
    this.name = 'UnsupportedAudioFormatError';
  }
}

export class EmptyRecordingError extends Error {
  constructor(message = 'Recording is empty or contains no speech') {
    super(message);
    this.name = 'EmptyRecordingError';
  }
}

export class RecordingTooLongError extends Error {
  constructor(maxSeconds: number) {
    super(`Recording is longer than ${maxSeconds} seconds`);
    this.name = 'RecordingTooLongError';
  }
}
