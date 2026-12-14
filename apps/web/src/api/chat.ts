import { getConversationId } from '@/helpers';
import type {
  ChatModel,
  ChatStreamEvent,
  Persona,
  StreamEventType,
} from '@jarvis/dto';
import { BASE_URL } from './client';

const toRequestBody = (
  message: string,
  model?: ChatModel,
  persona?: Persona,
  file?: File,
) => {
  const conversationId = getConversationId();

  if (!file) {
    return {
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ conversationId, message, model, persona }),
    };
  }

  const form = new FormData();
  if (conversationId) form.append('conversationId', conversationId);
  form.append('message', message);
  if (model) form.append('model', model);
  if (persona) form.append('persona', persona);
  form.append('file', file);
  return { body: form };
};

export async function* streamChat(
  message: string,
  model: ChatModel | undefined,
  persona: Persona | undefined,
  file?: File,
  signal?: AbortSignal,
): AsyncGenerator<ChatStreamEvent> {
  const response = await fetch(`${BASE_URL}/agent/chat/stream`, {
    method: 'POST',
    ...toRequestBody(message, model, persona, file),
    signal,
  });

  if (!response.ok) {
    throw new Error('Failed to stream chat');
  }

  const reader = response.body?.getReader();
  if (!reader) {
    throw new Error('Failed to read response body');
  }

  const decoder = new TextDecoder();
  let done = false;
  let buffer = '';

  try {
    while (!done) {
      const { value, done: readerDone } = await reader.read();
      done = readerDone;
      if (value) {
        buffer += decoder.decode(value, { stream: true });
        const frames = buffer.split('\n\n');
        buffer = frames.pop() ?? '';

        for (const frame of frames) {
          const lines = frame.split('\n');
          const eventLine = lines.find((line) => line.startsWith('event:'));
          const dataLine = lines.find((line) => line.startsWith('data:'));

          if (!eventLine || !dataLine) {
            continue;
          }

          const type = eventLine
            .slice('event:'.length)
            .trim() as StreamEventType;
          const data = JSON.parse(dataLine.slice('data:'.length).trim());
          yield { type, ...data };
        }
      }
    }
  } finally {
    reader.releaseLock();
  }
}
