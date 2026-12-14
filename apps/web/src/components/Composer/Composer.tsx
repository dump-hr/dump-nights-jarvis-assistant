import {
  ACCEPTED_FILES,
  UltronStatusLabels,
  VoiceStatus,
  VoiceStatusLabels,
} from '@/helpers';
import { useSettings } from '@/hooks';
import { MAX_FILE_SIZE, Persona } from '@jarvis/dto';
import {
  Mic,
  Paperclip,
  SendHorizontal,
  Square,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useRef, useState, type ChangeEvent, type SubmitEvent } from 'react';
import toast from 'react-hot-toast';
import styles from './Composer.module.scss';

interface ComposerProps {
  status: VoiceStatus;
  voiceReplies: boolean;
  onToggleVoiceReplies: () => void;
  attachment?: File;
  onAttach: (file?: File) => void;
  onSend: (text: string) => void;
  onStartRecording: () => void;
  onStopRecording: () => void;
  onStopSpeaking: () => void;
}

export const Composer = ({
  status,
  voiceReplies,
  onToggleVoiceReplies,
  attachment,
  onAttach,
  onSend,
  onStartRecording,
  onStopRecording,
  onStopSpeaking,
}: ComposerProps) => {
  const [text, setText] = useState('');
  const { persona } = useSettings();
  const labels =
    persona === Persona.Ultron ? UltronStatusLabels : VoiceStatusLabels;
  const fileInput = useRef<HTMLInputElement>(null);

  const recording = status === VoiceStatus.Recording;
  const speaking = status === VoiceStatus.Speaking;
  const idle = status === VoiceStatus.Idle;
  const trimmed = text.trim();

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!idle || !trimmed) return;

    onSend(trimmed);
    setText('');
  };

  const pickFile = (event: ChangeEvent<HTMLInputElement>) => {
    const picked = event.target.files?.[0];
    event.target.value = '';

    if (!picked) return;

    if (picked.size > MAX_FILE_SIZE) {
      toast.error('File is too large. The maximum is 10 MB.');
      return;
    }

    onAttach(picked);
  };

  return (
    <form className={styles.composer} onSubmit={submit}>
      <input
        ref={fileInput}
        type="file"
        accept={ACCEPTED_FILES}
        className={styles.file}
        onChange={pickFile}
      />

      <button
        type="button"
        className={styles.icon}
        onClick={() => fileInput.current?.click()}
        disabled={!idle}
        aria-label="Attach a document"
      >
        <Paperclip size={20} />
      </button>

      {attachment && (
        <div className={styles.attachment}>
          <span className={styles.attachmentName}>{attachment.name}</span>
          <button
            type="button"
            className={styles.remove}
            onClick={() => onAttach(undefined)}
            disabled={!idle}
            aria-label="Remove attachment"
          >
            <X size={14} />
          </button>
        </div>
      )}

      <span className={styles.prompt} aria-hidden>
        &gt;
      </span>

      {recording || speaking ? (
        <div className={`${styles.live} ${recording ? styles.recording : ''}`}>
          {labels[status]}
        </div>
      ) : (
        <input
          className={styles.input}
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder={labels[status]}
          disabled={!idle}
        />
      )}

      <button
        type="button"
        className={styles.icon}
        onClick={onToggleVoiceReplies}
        aria-pressed={voiceReplies}
        aria-label={voiceReplies ? 'Mute replies' : 'Speak replies'}
      >
        {voiceReplies ? <Volume2 size={20} /> : <VolumeX size={20} />}
      </button>

      {recording || speaking ? (
        <button
          type="button"
          className={`${styles.action} ${recording ? styles.recording : ''}`}
          onClick={recording ? onStopRecording : onStopSpeaking}
          aria-label="Stop"
        >
          <Square size={20} />
        </button>
      ) : trimmed ? (
        <button
          type="submit"
          className={styles.action}
          aria-label="Send"
          disabled={!idle}
        >
          <SendHorizontal size={20} />
        </button>
      ) : (
        <button
          type="button"
          className={styles.action}
          onClick={onStartRecording}
          disabled={!idle}
          aria-label="Record"
        >
          <Mic size={20} />
        </button>
      )}
    </form>
  );
};
