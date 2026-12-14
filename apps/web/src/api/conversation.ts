import {
  clearConversationId,
  getConversationId,
  MessageRole,
  splitAttachment,
} from '@/helpers';
import { ConversationRole, type ConversationDto } from '@jarvis/dto';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { get } from './request';

const fetchMessages = async (conversationId: string) => {
  let conversation: ConversationDto;

  try {
    conversation = await get<ConversationDto>(
      `/agent/conversations/${conversationId}`,
    );
  } catch (e) {
    if (/not found/i.test(String(e))) {
      clearConversationId();
      return [];
    }
    throw e;
  }

  return conversation.messages.map(({ role, text, quizId }) => {
    const isUser = role === ConversationRole.User;

    return {
      role: isUser ? MessageRole.User : MessageRole.Jarvis,
      quizId,
      ...(isUser ? splitAttachment(text) : { text }),
    };
  });
};

export const useConversation = () => {
  const [conversationId] = useState(getConversationId);

  return useQuery({
    queryKey: ['conversation', conversationId],
    queryFn: () => fetchMessages(conversationId!),
    enabled: Boolean(conversationId),
    staleTime: Infinity,
    gcTime: 0,
    retry: false,
  });
};
