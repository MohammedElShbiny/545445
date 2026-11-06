import CryptoJS from 'crypto-js';

// The app secret should come from environment variables for security
const APP_SECRET = import.meta.env.VITE_APP_SECRET || 'HERO_DIABETES_SUPER_SECRET_KEY_2026';
// We double hash it (SHA256) for the encryption key as requested
const ENCRYPTION_KEY = CryptoJS.SHA256(CryptoJS.SHA256(APP_SECRET)).toString();

export const encryptData = (data: any): string => {
  const jsonStr = JSON.stringify(data);
  return CryptoJS.AES.encrypt(jsonStr, ENCRYPTION_KEY).toString();
};

export const decryptData = (ciphertext: string): any => {
  if (!ciphertext) return null;
  // If it's not encrypted (e.g. legacy data), return it as is or try parse
  if (!ciphertext.startsWith('U2FsdGVkX1')) {
    return ciphertext;
  }

  try {
    const bytes = CryptoJS.AES.decrypt(ciphertext, ENCRYPTION_KEY);
    const decryptedData = bytes.toString(CryptoJS.enc.Utf8);
    return JSON.parse(decryptedData);
  } catch (e) {
    console.error("Failed to decrypt data", e);
    // fallback if parse fails
    return null;
  }
};

export const getApiSignature = (payload: string = ''): string => {
  return CryptoJS.SHA1(payload + APP_SECRET).toString();
};
