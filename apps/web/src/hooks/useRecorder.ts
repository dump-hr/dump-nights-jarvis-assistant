import { createMediaRecorder, getAudioContext } from '@/helpers';
import { useRef, useState } from 'react';

export const useRecorder = () => {
  const [isRecording, setIsRecording] = useState(false);
  const [analyser, setAnalyser] = useState<AnalyserNode | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);

  const start = async (onFinish: (audio: Blob) => void) => {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const context = getAudioContext();
    await context.resume();

    const input = context.createAnalyser();
    context.createMediaStreamSource(stream).connect(input);
    setAnalyser(input);

    const chunks: Blob[] = [];
    const mediaRecorder = createMediaRecorder(stream);

    mediaRecorder.ondataavailable = (event) => chunks.push(event.data);
    mediaRecorder.onstop = () => {
      stream.getTracks().forEach((track) => track.stop());
      setAnalyser(null);
      setIsRecording(false);
      onFinish(new Blob(chunks, { type: mediaRecorder.mimeType }));
    };

    mediaRecorder.start();
    recorder.current = mediaRecorder;
    setIsRecording(true);
  };

  const stop = () => recorder.current?.stop();

  return { isRecording, analyser, start, stop };
};
