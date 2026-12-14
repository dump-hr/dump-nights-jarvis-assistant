import { AssistantContext, useVoiceAssistant } from '@/hooks';
import type { ReactNode } from 'react';

interface AssistantProviderProps {
  children: ReactNode;
}

export const AssistantProvider = ({ children }: AssistantProviderProps) => {
  const assistant = useVoiceAssistant();

  return (
    <AssistantContext.Provider value={assistant}>
      {children}
    </AssistantContext.Provider>
  );
};
