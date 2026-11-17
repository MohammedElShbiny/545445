import { GoogleAuthProvider, User, signInWithPopup } from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import { app, auth } from '../firebase';
import { encryptData, decryptData } from './encryption';
import { sendEncryptedApiCall } from './secureApi';

export { app, auth };

const provider = new GoogleAuthProvider();
provider.addScope('https://www.googleapis.com/auth/drive.file');

let cachedAccessToken: string | null = null;

export const getFirebaseInfo = () => {
  const currentDomain = typeof window !== 'undefined' ? window.location.hostname : 'unknown';
  return {
    projectId: firebaseConfig.projectId,
    authDomain: firebaseConfig.authDomain,
    currentDomain,
    isLocalhost: currentDomain === 'localhost' || currentDomain === '127.0.0.1'
  };
};

export const googleSignIn = async (): Promise<{ user: User; accessToken: string } | null> => {
  try {
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Failed to get access token from Firebase Auth');
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } catch (error: any) {
    console.error('Sign in error:', error);
    if (error?.code === 'auth/unauthorized-domain' || error?.message?.includes('unauthorized-domain')) {
      const { currentDomain, projectId, authDomain } = getFirebaseInfo();
      const err = new Error(`unauthorized-domain: Firebase Auth domain unauthorized (${currentDomain}). Project ID: ${projectId}, Auth Domain: ${authDomain}`);
      (err as any).code = 'auth/unauthorized-domain';
      throw err;
    }
    throw error;
  }
};

export const getAccessToken = () => cachedAccessToken;

const FILE_NAME = 'HeroSugarData.json';

export const backupToDrive = async (data: any) => {
  let token = getAccessToken();
  if (!token) {
    const res = await googleSignIn();
    if (res) token = res.accessToken;
  }
  if (!token) throw new Error('Not authenticated');

  const encryptedData = encryptData(data);
  const res = await sendEncryptedApiCall<any>('DRIVE_BACKUP', {
    accessToken: token,
    fileName: FILE_NAME,
    encryptedData,
  });
  if (!res || res.status !== 'success') {
    throw new Error(res?.message || 'Drive backup via server gateway failed');
  }
  return res.file;
};

export const restoreFromDrive = async () => {
  let token = getAccessToken();
  if (!token) {
    const res = await googleSignIn();
    if (res) token = res.accessToken;
  }
  if (!token) throw new Error('Not authenticated');

  const res = await sendEncryptedApiCall<any>('DRIVE_RESTORE', {
    accessToken: token,
    fileName: FILE_NAME,
  });
  if (!res || res.status !== 'success' || !res.encryptedText) {
    throw new Error(res?.message || 'Backup file not found on Drive');
  }
  return decryptData(res.encryptedText);
};

export const deleteFromDrive = async () => {
  let token = getAccessToken();
  if (!token) {
    const res = await googleSignIn();
    if (res) token = res.accessToken;
  }
  if (!token) throw new Error('Not authenticated');

  const res = await sendEncryptedApiCall<any>('DRIVE_DELETE', {
    accessToken: token,
    fileName: FILE_NAME,
  });
  if (!res || res.status !== 'success') {
    throw new Error(res?.message || 'Failed to delete file from Drive');
  }
};
