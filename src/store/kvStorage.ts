import Storage from 'expo-sqlite/kv-store';
import { createJSONStorage } from 'zustand/middleware';

/**
 * zustand storage backed by expo-sqlite's key-value store. Reads are synchronous,
 * so saved choices (theme, language) apply on the very first frame.
 */
export function createKvStorage<T>() {
  return createJSONStorage<T>(() => ({
    getItem: (key) => Storage.getItemSync(key),
    setItem: (key, value) => Storage.setItemSync(key, value),
    removeItem: (key) => {
      Storage.removeItemSync(key);
    },
  }));
}
