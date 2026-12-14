import { Button } from '@/components/Button';
import { Composer } from '@/components/Composer';
import { Core } from '@/components/Core';
import { MessageList } from '@/components/MessageList';
import { VoiceStatus } from '@/helpers';
import { useAssistant } from '@/hooks';
import { SquarePen } from 'lucide-react';
import styles from './VoiceAssistant.module.scss';

export const VoiceAssistant = () => {
  const assistant = useAssistant();

  return (
    <div className={styles.assistant}>
      <Core
        status={assistant.status}
        analyser={assistant.analyser}
        compact={assistant.messages.length > 0}
      />

      {assistant.messages.length > 0 && (
        <Button
          variant="ghost"
          icon={<SquarePen size={18} />}
          className={styles.newChat}
          disabled={assistant.status !== VoiceStatus.Idle}
          onClick={assistant.newChat}
        >
          New chat
        </Button>
      )}

      <MessageList
        messages={assistant.messages}
        failedMessage={assistant.failedMessage}
        retryDisabled={assistant.status !== VoiceStatus.Idle}
        streaming={assistant.status === VoiceStatus.Processing}
        onRetry={assistant.retry}
      />

      <Composer
        status={assistant.status}
        voiceReplies={assistant.voiceReplies}
        onToggleVoiceReplies={assistant.toggleVoiceReplies}
        attachment={assistant.attachment}
        onAttach={assistant.attach}
        onSend={assistant.sendText}
        onStartRecording={assistant.startRecording}
        onStopRecording={assistant.stopRecording}
        onStopSpeaking={assistant.stopSpeaking}
      />
    </div>
  );
};
