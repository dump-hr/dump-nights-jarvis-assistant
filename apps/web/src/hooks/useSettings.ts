import { createContext, useContext } from 'react';
import type { useSettingsState } from './useSettingsState';

export type Settings = ReturnType<typeof useSettingsState>;

export const SettingsContext = createContext<Settings | undefined>(undefined);

export const useSettings = () => {
  const settings = useContext(SettingsContext);

  if (!settings) {
    throw new Error('useSettings must be used inside SettingsProvider');
  }

  return settings;
};
