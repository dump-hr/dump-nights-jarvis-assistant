import type { MessageRole } from '@/helpers';
import type { Message } from '@/types';
import { useRef, useState } from 'react';

export const useMessages = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const nextId = useRef(0);

  const add = (
    role: MessageRole,
    text: string,
    quizId?: string,
    attachment?: string,
  ) => {
    const id = nextId.current++;
    setMessages((prev) => [...prev, { id, role, text, quizId, attachment }]);
    return id;
  };

  const attachQuiz = (id: number, quizId: string) =>
    setMessages((prev) =>
      prev.map((message) =>
        message.id === id ? { ...message, quizId } : message,
      ),
    );

  const append = (id: number, text: string) =>
    setMessages((prev) =>
      prev.map((message) =>
        message.id === id ? { ...message, text: message.text + text } : message,
      ),
    );

  const update = (id: number, text: string) =>
    setMessages((prev) =>
      prev.map((message) =>
        message.id === id ? { ...message, text } : message,
      ),
    );

  const remove = (id: number) =>
    setMessages((prev) => prev.filter((message) => message.id !== id));

  const load = (messages: Omit<Message, 'id'>[]) => {
    setMessages(messages.map((message, id) => ({ id, ...message })));
    nextId.current = messages.length;
  };

  const clear = () => setMessages([]);

  return { messages, add, append, update, attachQuiz, remove, load, clear };
};
