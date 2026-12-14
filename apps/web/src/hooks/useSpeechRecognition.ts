import {
  createMediaRecorder,
  getAudioContext,
  getRecognitionConstructor,
  isQuietRecognitionError,
  isUnavailableRecognitionError,
  markSpeechRecognitionUnavailable,
} from '@/helpers';
import { useRef, useState } from 'react';

interface RecognitionHandlers {
  onFinish: (text: string) => void;
  onFallback: (audio: Blob) => void;
  onError: (error: string) => void;
}

export const useSpeechRecognition = () => {
  const [isRecording, setIsRecording] = useState(false);
  const [analyser, setAnalyser] = useState<AnalyserNode | null>(null);
  const stopSession = useRef<(() => void) | null>(null);

  const start = async (
    lang: string,
    { onFinish, onFallback, onError }: RecognitionHandlers,
  ) => {
    const Recognition = getRecognitionConstructor();
    if (!Recognition) {
      throw new Error('This browser cannot recognize speech');
    }

    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const context = getAudioContext();
    await context.resume();
    const input = context.createAnalyser();
    context.createMediaStreamSource(stream).connect(input);

    const chunks: Blob[] = [];
    const mediaRecorder = createMediaRecorder(stream);
    mediaRecorder.ondataavailable = (event) => chunks.push(event.data);

    const session = new Recognition();
    session.lang = lang;
    session.continuous = true;
    session.interimResults = false;

    let text = '';
    let failure: string | undefined;
    let stopped = false;
    let recordingOnly = false;

    const finish = (deliver: (audio: Blob) => void) => {
      stopSession.current = null;
      mediaRecorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        setAnalyser(null);
        setIsRecording(false);
        deliver(new Blob(chunks, { type: mediaRecorder.mimeType }));
      };
      mediaRecorder.stop();
    };

    session.onresult = ({ results }) => {
      text = Array.from(results)
        .filter((result) => result.isFinal)
        .map((result) => result[0].transcript.trim())
        .join(' ');
    };
    session.onerror = ({ error }) => {
      failure = error;
    };
    session.onend = () => {
      if (failure && isUnavailableRecognitionError(failure)) {
        markSpeechRecognitionUnavailable();
        if (stopped) {
          finish(onFallback);
        } else {
          recordingOnly = true;
        }
        return;
      }

      finish(() => {
        if (failure && !isQuietRecognitionError(failure)) {
          onError(failure);
          return;
        }
        onFinish(text.trim());
      });
    };

    try {
      mediaRecorder.start();
      session.start();
    } catch (error) {
      if (mediaRecorder.state !== 'inactive') mediaRecorder.stop();
      stream.getTracks().forEach((track) => track.stop());
      throw error;
    }

    stopSession.current = () => {
      stopped = true;
      if (recordingOnly) {
        finish(onFallback);
      } else {
        session.stop();
      }
    };
    setAnalyser(input);
    setIsRecording(true);
  };

  const stop = () => stopSession.current?.();

  return { isRecording, analyser, start, stop };
};
