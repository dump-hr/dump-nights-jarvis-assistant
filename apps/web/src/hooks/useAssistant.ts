import { createContext, useContext } from 'react';
import type { useVoiceAssistant } from './useVoiceAssistant';

export type Assistant = ReturnType<typeof useVoiceAssistant>;

export const AssistantContext = createContext<Assistant | undefined>(undefined);

export const useAssistant = () => {
  const assistant = useContext(AssistantContext);

  if (!assistant) {
    throw new Error('useAssistant must be used inside AssistantProvider');
  }

  return assistant;
};
