const mimeTypes = [
  'audio/ogg;codecs=opus',
  'audio/webm;codecs=opus',
  'audio/mp4',
];

export const createMediaRecorder = (stream: MediaStream) => {
  const mimeType = mimeTypes.find((type) => MediaRecorder.isTypeSupported(type));
  return new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
};
