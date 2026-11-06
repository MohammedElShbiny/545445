import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, signInWithPopup, GoogleAuthProvider, User } from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import { encryptData, decryptData } from './encryption';

export const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
export const auth = getAuth(app);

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
    if (!token) throw new Error("Not authenticated");

    const searchRes = await fetch(`https://www.googleapis.com/drive/v3/files?q=name='${FILE_NAME}' and trashed=false`, {
        headers: { Authorization: `Bearer ${token}` }
    });
    const searchData = await searchRes.json();
    let fileId = searchData.files && searchData.files.length > 0 ? searchData.files[0].id : null;

    const metadata = {
        name: FILE_NAME,
        mimeType: 'text/plain'
    };

    // Encrypt Data before syncing to Google Drive
    const encryptedData = encryptData(data);
    const file = new Blob([encryptedData], { type: 'text/plain' });

    const form = new FormData();
    form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
    form.append('file', file);

    const url = fileId 
        ? `https://www.googleapis.com/upload/drive/v3/files/${fileId}?uploadType=multipart`
        : `https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart`;

    const method = fileId ? 'PATCH' : 'POST';

    const uploadRes = await fetch(url, {
        method,
        headers: {
            Authorization: `Bearer ${token}`
        },
        body: form
    });
    return uploadRes.json();
};

export const restoreFromDrive = async () => {
    let token = getAccessToken();
    if (!token) {
      const res = await googleSignIn();
      if (res) token = res.accessToken;
    }
    if (!token) throw new Error("Not authenticated");

    const searchRes = await fetch(`https://www.googleapis.com/drive/v3/files?q=name='${FILE_NAME}' and trashed=false`, {
        headers: { Authorization: `Bearer ${token}` }
    });
    const searchData = await searchRes.json();
    let fileId = searchData.files && searchData.files.length > 0 ? searchData.files[0].id : null;

    if (!fileId) throw new Error("Backup file not found on Drive");

    const downloadRes = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`, {
        headers: { Authorization: `Bearer ${token}` }
    });
    
    if (!downloadRes.ok) throw new Error("Failed to download data");

    const encryptedText = await downloadRes.text();
    const data = decryptData(encryptedText);
    return data;
};

export const deleteFromDrive = async () => {
    let token = getAccessToken();
    if (!token) {
      const res = await googleSignIn();
      if (res) token = res.accessToken;
    }
    if (!token) throw new Error("Not authenticated");

    const searchRes = await fetch(`https://www.googleapis.com/drive/v3/files?q=name='${FILE_NAME}' and trashed=false`, {
        headers: { Authorization: `Bearer ${token}` }
    });
    const searchData = await searchRes.json();
    let fileId = searchData.files && searchData.files.length > 0 ? searchData.files[0].id : null;

    if (!fileId) return; // Nothing to delete

    const deleteRes = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
    });

    if (!deleteRes.ok) throw new Error("Failed to delete file from Drive");
};
