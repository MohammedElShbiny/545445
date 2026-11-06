import { encryptData, decryptData } from './encryption';

export const secureStorage = {
  setItem: (key: string, value: any) => {
    try {
      const encrypted = encryptData(value);
      localStorage.setItem(key, encrypted);
    } catch (e) {
      console.warn(`Failed to securely save item "${key}" to storage:`, e);
    }
  },
  getItem: (key: string): any => {
    try {
      const data = localStorage.getItem(key);
      if (!data) return null;
      return decryptData(data);
    } catch (e) {
      console.warn(`Failed to securely retrieve item "${key}" from storage:`, e);
      return null;
    }
  },
  getJson: (key: string, defaultValue: any = null): any => {
    try {
      let data = secureStorage.getItem(key);
      if (data === null || data === undefined) return defaultValue;
      if (typeof data === 'string') {
        try {
          data = JSON.parse(data);
        } catch {
          return defaultValue;
        }
      }
      // If double-encoded string, try parsing once more
      if (typeof data === 'string') {
        try {
          data = JSON.parse(data);
        } catch {}
      }
      return data;
    } catch {
      return defaultValue;
    }
  },
  removeItem: (key: string) => {
    try {
      localStorage.removeItem(key);
    } catch (e) {
      console.warn(`Failed to remove item "${key}" from storage:`, e);
    }
  },
  clear: () => {
    try {
      localStorage.clear();
    } catch (e) {
      console.warn("Failed to clear storage:", e);
    }
  }
};
