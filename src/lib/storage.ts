import { encryptData, decryptData } from './encryption';

export const secureStorage = {
  setItem: (key: string, value: any) => {
    // Encrypt all data in SHA256 hashed key + AES
    const encrypted = encryptData(value);
    localStorage.setItem(key, encrypted);
  },
  getItem: (key: string): any => {
    const data = localStorage.getItem(key);
    if (!data) return null;
    return decryptData(data);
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
    localStorage.removeItem(key);
  },
  clear: () => {
    localStorage.clear();
  }
};
