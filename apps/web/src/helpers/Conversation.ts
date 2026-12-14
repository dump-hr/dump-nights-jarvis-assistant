import { AppStorage, StorageKey } from './AppStorage';

export const getConversationId = () =>
  AppStorage.get(StorageKey.ConversationId);

export const setConversationId = (id: string) =>
  AppStorage.set(StorageKey.ConversationId, id);

export const clearConversationId = () =>
  AppStorage.remove(StorageKey.ConversationId);
