import { AppStorage, StorageKey } from '@/helpers';
import { useState } from 'react';

export const useLocalStorage = <T extends string>(key: StorageKey) => {
  const [value, setValue] = useState<T | undefined>(
    () => AppStorage.get(key) as T | undefined,
  );

  const update = (next: T) => {
    AppStorage.set(key, next);
    setValue(next);
  };

  return [value, update] as const;
};
