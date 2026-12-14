import { SettingsContext, useSettingsState } from '@/hooks';
import type { ReactNode } from 'react';

interface SettingsProviderProps {
  children: ReactNode;
}

export const SettingsProvider = ({ children }: SettingsProviderProps) => {
  const settings = useSettingsState();

  return (
    <SettingsContext.Provider value={settings}>
      {children}
    </SettingsContext.Provider>
  );
};
