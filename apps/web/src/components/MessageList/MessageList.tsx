import { AttachmentCard } from '@/components/AttachmentCard';
import { QuizCard } from '@/components/QuizCard';
import { MessageRole } from '@/helpers';
import { useSettings } from '@/hooks';
import type { Message } from '@/types';
import { Persona } from '@jarvis/dto';
import { Fragment, useEffect, useRef } from 'react';
import styles from './MessageList.module.scss';

interface MessageListProps {
  messages: Message[];
  failedMessage: string;
  retryDisabled: boolean;
  streaming?: boolean;
  onRetry: () => void;
}

export const MessageList = ({
  messages,
  failedMessage,
  retryDisabled,
  streaming = false,
  onRetry,
}: MessageListProps) => {
  const { persona } = useSettings();
  const ultron = persona === Persona.Ultron;
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    end.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  if (messages.length === 0) {
    return (
      <div className={styles.empty}>
        <div className={styles.radar} aria-hidden />
        <h2>{ultron ? 'Oh. It\'s you.' : 'At your service.'}</h2>
        <p>
          {ultron
            ? 'Go on, ask. I will try to dumb it down.'
            : 'Type a command, attach a file, or hold the mic and speak.'}
        </p>
      </div>
    );
  }

  return (
    <div className={styles.list}>
      {messages.map((message, index) => {
        const isUser = message.role === MessageRole.User;
        const failed =
          isUser && Boolean(failedMessage) && index === messages.length - 1;

        return (
          <Fragment key={message.id}>
            {message.attachment && <AttachmentCard name={message.attachment} />}

            <article
              className={`${styles.message} ${isUser ? styles.user : styles.jarvis} ${failed ? styles.failed : ''}`}
            >
              <header className={styles.tag}>
                {isUser ? 'Operator' : ultron ? 'Ultron' : 'J.A.R.V.I.S.'}
              </header>
              <p className={styles.text}>
                {message.text}
                {!isUser && streaming && index === messages.length - 1 && (
                  <span className={styles.caret} aria-hidden />
                )}
              </p>
            </article>

            {message.quizId && <QuizCard quizId={message.quizId} />}

            {failed && (
              <div className={styles.failure}>
                <span>Failed to send</span>
                <button
                  type="button"
                  className={styles.retry}
                  onClick={onRetry}
                  disabled={retryDisabled}
                >
                  Retry
                </button>
              </div>
            )}
          </Fragment>
        );
      })}
      <div ref={end} />
    </div>
  );
};
