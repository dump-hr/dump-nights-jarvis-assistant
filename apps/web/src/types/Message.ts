import type { MessageRole } from '@/helpers';

export interface Message {
  id: number;
  role: MessageRole;
  text: string;
  quizId?: string;
  attachment?: string;
}
