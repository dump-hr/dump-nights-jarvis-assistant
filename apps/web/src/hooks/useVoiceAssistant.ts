import {
  quizKeys,
  streamChat,
  useConversation,
  streamSpeech,
  useTranscribe,
} from '@/api';
import {
  EMPTY_RECORDING_REPLY,
  isEmptyRecording,
  MessageRole,
  clearConversationId,
  setConversationId,
  fileTitle,
  isSpeechRecognitionAvailable,
  toErrorMessage,
  toRecognitionErrorMessage,
  toRecognitionLanguage,
  VoiceStatus,
} from '@/helpers';
import { StreamEventType } from '@jarvis/dto';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { triggerChatEgg } from './useEasterEggs';
import { useMessages } from './useMessages';
import { usePlayer } from './usePlayer';
import { useRecorder } from './useRecorder';
import { useSettings } from './useSettings';
import { useSpeechRecognition } from './useSpeechRecognition';

export const useVoiceAssistant = () => {
  const [processing, setProcessing] = useState(false);
  const [voiceReplies, setVoiceReplies] = useState(true);
  const [failedMessage, setFailedMessage] = useState('');
  const [failedFile, setFailedFile] = useState<File>();
  const [attachment, setAttachment] = useState<File>();
  const attachmentRef = useRef<File | undefined>(undefined);
  const speechRequest = useRef<AbortController | null>(null);

  const { messages, add, append, update, attachQuiz, remove, load, clear } =
    useMessages();
  const settings = useSettings();
  const recorder = useRecorder();
  const recognition = useSpeechRecognition();
  const recognitionLanguage = toRecognitionLanguage(settings.speechInput);
  const player = usePlayer();

  const transcribe = useTranscribe();

  const history = useConversation();
  const queryClient = useQueryClient();

  const quizCreated = () =>
    void queryClient.invalidateQueries({ queryKey: quizKeys.list });

  useEffect(() => {
    if (history.data && messages.length === 0) load(history.data);
  }, [history.data]);

  const attach = (file?: File) => {
    attachmentRef.current = file;
    setAttachment(file);
  };

  const takeAttachment = () => {
    const file = attachmentRef.current;
    attach(undefined);
    return file;
  };

  const getStatus = (): VoiceStatus => {
    if (recorder.isRecording || recognition.isRecording) {
      return VoiceStatus.Recording;
    }

    if (player.isPlaying) {
      return VoiceStatus.Speaking;
    }

    if (processing) {
      return VoiceStatus.Processing;
    }

    return VoiceStatus.Idle;
  };

  const cancelSpeech = () => {
    speechRequest.current?.abort();
    speechRequest.current = null;
    player.stop();
  };

  const speakInBackground = (answer: string) => {
    cancelSpeech();
    const controller = new AbortController();
    speechRequest.current = controller;
    const isCurrent = () => !controller.signal.aborted;

    streamSpeech({
      text: answer,
      voice: settings.speechVoice,
      ttsModel: settings.ttsModel,
      persona: settings.persona,
      signal: controller.signal,
    })
      .then(({ stream, sampleRate }) =>
        player.playStream(stream, sampleRate, isCurrent),
      )
      .catch((e) => {
        if (isCurrent()) toast.error(toErrorMessage(e));
      })
      .finally(() => {
        if (speechRequest.current === controller) speechRequest.current = null;
      });
  };

  const run = async (task: () => Promise<void>) => {
    cancelSpeech();
    setProcessing(true);

    try {
      await task();
    } catch (e) {
      if (isEmptyRecording(e)) add(MessageRole.Jarvis, EMPTY_RECORDING_REPLY);
    } finally {
      setProcessing(false);
    }
  };

  const streamReply = async (text: string, file?: File) => {
    const id = add(MessageRole.Jarvis, '');
    let answer = '';

    try {
      for await (const event of streamChat(
        text,
        settings.model,
        settings.persona,
        file,
      )) {
        if (event.type === StreamEventType.Text) {
          append(id, event.text);
        }

        if (event.type === StreamEventType.ToolCall) {
          update(id, '');
        }

        if (event.type === StreamEventType.Done) {
          setConversationId(event.conversationId);
          answer = event.answer;
          update(id, event.answer);
          if (event.quizId) {
            attachQuiz(id, event.quizId);
            quizCreated();
          }
        }

        if (event.type === StreamEventType.Error) {
          throw event.message;
        }
      }
    } catch (e) {
      remove(id);
      toast.error(toErrorMessage(e));
      setFailedMessage(text);
      setFailedFile(file);
      return;
    }

    setFailedMessage('');
    setFailedFile(undefined);
    if (voiceReplies && answer) speakInBackground(answer);
  };

  const sendText = (text: string) => {
    const file = takeAttachment();
    triggerChatEgg(text, settings.persona);

    return run(async () => {
      setFailedMessage('');
      add(MessageRole.User, text, undefined, file && fileTitle(file.name));
      await streamReply(text, file);
    });
  };

  const retry = () => run(() => streamReply(failedMessage, failedFile));

  const sendAudio = (audio: Blob) => {
    const file = takeAttachment();

    return run(async () => {
      setFailedMessage('');
      const text = await transcribe.mutateAsync(audio);

      add(MessageRole.User, text, undefined, file && fileTitle(file.name));
      await streamReply(text, file);
    });
  };

  const sendTranscript = (text: string) => {
    if (!text) {
      add(MessageRole.Jarvis, EMPTY_RECORDING_REPLY);
      return;
    }
    return sendText(text);
  };

  const newChat = () => {
    cancelSpeech();
    clearConversationId();
    clear();
    attach(undefined);
    setFailedMessage('');
    setFailedFile(undefined);
  };

  const startRecording = async () => {
    cancelSpeech();
    try {
      if (recognitionLanguage && isSpeechRecognitionAvailable()) {
        await recognition.start(recognitionLanguage, {
          onFinish: sendTranscript,
          onFallback: (audio) => {
            toast('Browser speech recognition is unavailable, so Gemini transcribes instead.');
            void sendAudio(audio);
          },
          onError: (error) => toast.error(toRecognitionErrorMessage(error)),
        });
      } else {
        await recorder.start(sendAudio);
      }
    } catch (e) {
      const denied = e instanceof DOMException && e.name === 'NotAllowedError';
      toast.error(denied ? 'Microphone access was denied' : toErrorMessage(e));
    }
  };

  return {
    status: getStatus(),
    messages,
    analyser: recorder.analyser ?? recognition.analyser ?? player.analyser,
    voiceReplies,
    toggleVoiceReplies: () => {
      if (voiceReplies) cancelSpeech();
      setVoiceReplies(!voiceReplies);
    },
    attachment,
    attach,
    sendText,
    failedMessage,
    retry,
    newChat,
    startRecording,
    stopRecording: () => {
      recorder.stop();
      recognition.stop();
    },
    stopSpeaking: cancelSpeech,
  };
};
