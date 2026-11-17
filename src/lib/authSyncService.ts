import {
  auth,
  signInWithFirebaseGoogle,
  signUpWithFirebaseEmail,
  signInWithFirebaseEmail,
  signOutFirebase,
} from '../firebase';
import { sendEncryptedApiCall } from './secureApi';
import { secureStorage } from './storage';
import {
  AllHeroUserData,
  DualSyncStatusReport,
  EncryptedVaultBundle,
  restoreDualEncryptedVault,
  syncDualEncryptedVault,
} from './dualCloudSync';
import { DailyReading, HistoryEntry } from '../types';

export interface AuthAccountSession {
  identityHash: string;
  name: string;
  email: string;
  emailMasked?: string;
  photoUrl?: string;
  provider: 'google' | 'email';
  firebaseUid?: string | null;
  supabaseBacked: boolean;
  lastSignedInAt: number;
}

export interface AuthSyncOutcome {
  session: AuthAccountSession;
  restoredBundle: EncryptedVaultBundle | null;
  restoredSource: 'firebase' | 'supabase' | 'gateway' | null;
  syncReport: DualSyncStatusReport | null;
  firebaseEmailConsoleNotice?: boolean;
}

const AUTH_SESSION_STORAGE_KEY = 'hero_auth_account';

export function getSavedAuthSession(): AuthAccountSession | null {
  try {
    const raw = secureStorage.getItem(AUTH_SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (parsed && typeof parsed.email === 'string' && typeof parsed.identityHash === 'string') {
      return parsed as AuthAccountSession;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveAuthSession(session: AuthAccountSession | null): void {
  if (!session) {
    secureStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
    return;
  }
  secureStorage.setItem(AUTH_SESSION_STORAGE_KEY, JSON.stringify(session));
  if (session.email) {
    secureStorage.setItem('hero_secret_email', session.email);
  }
}

export interface SyncPayloadInput {
  heroId: string;
  heroName: string;
  age?: string;
  allUserData?: Partial<AllHeroUserData>;
  readings: DailyReading[];
  history?: HistoryEntry[];
  hideDirectRequests?: boolean;
}

export async function signInWithGoogleAndSyncAll(
  localData: SyncPayloadInput
): Promise<AuthSyncOutcome> {
  const user = await signInWithFirebaseGoogle();
  const email = (user.email || '').trim().toLowerCase();
  const name = user.displayName || localData.heroName || 'Hero';
  const photoUrl = user.photoURL || '';

  if (!email) {
    throw new Error('Google account did not return an email address.');
  }

  secureStorage.setItem('hero_secret_email', email);

  // Register/sync Google identity in Supabase PostgreSQL (hero_auth_accounts) via encrypted gateway
  const gwRes = await sendEncryptedApiCall<any>(
    'AUTH_GOOGLE_SYNC',
    {
      email,
      name,
      firebaseUid: user.uid,
      photoUrl,
    },
    12000
  );

  const session: AuthAccountSession = {
    identityHash: gwRes?.account?.identityHash || '',
    name,
    email,
    emailMasked: gwRes?.account?.emailMasked,
    photoUrl,
    provider: 'google',
    firebaseUid: user.uid,
    supabaseBacked: Boolean(gwRes?.account?.supabaseBacked ?? true),
    lastSignedInAt: Date.now(),
  };

  // Check for existing encrypted vault data on Firebase / Supabase
  const restored = await restoreDualEncryptedVault({
    heroId: localData.heroId,
    heroEmail: email,
  });

  if (!session.identityHash) {
    session.identityHash = restored.identityHash;
  }
  saveAuthSession(session);

  // If user already has local readings/profile or no remote bundle yet, push AES-256 encrypted bundle to both Firebase & Supabase
  let syncReport: DualSyncStatusReport | null = null;
  const hasLocalReadings = (localData.readings?.length || 0) > 0 || (localData.history?.length || 0) > 0;
  if (!restored.bundle || hasLocalReadings) {
    syncReport = await syncDualEncryptedVault({
      ...localData,
      heroName: restored.bundle?.profile?.name || name,
      heroEmail: email,
      allUserData: {
        ...(localData.allUserData || {}),
        userEmail: email,
        userName: restored.bundle?.allUserData?.userName || localData.heroName || name,
      },
    });
  }

  return {
    session,
    restoredBundle: restored.bundle,
    restoredSource: restored.source,
    syncReport,
  };
}

export async function signUpWithEmailAndSyncAll(params: {
  name: string;
  email: string;
  password: string;
  localData: SyncPayloadInput;
}): Promise<AuthSyncOutcome> {
  const email = params.email.trim().toLowerCase();
  const name = params.name.trim() || params.localData.heroName || 'Hero';

  // Optional Firebase Email/Password link (if enabled in Firebase Console)
  const fbAttempt = await signUpWithFirebaseEmail(email, params.password, name).catch(() => ({
    user: null,
    notEnabledInConsole: true,
  }));

  const gwRes = await sendEncryptedApiCall<any>(
    'AUTH_SIGNUP',
    {
      name,
      email,
      password: params.password,
      firebaseUid: fbAttempt.user?.uid || auth.currentUser?.uid || null,
    },
    12000
  );

  if (gwRes?.status !== 'success' || !gwRes?.account) {
    throw new Error('Could not create account.');
  }

  const session: AuthAccountSession = {
    identityHash: gwRes.account.identityHash,
    name: gwRes.account.name || name,
    email: gwRes.account.email || email,
    emailMasked: gwRes.account.emailMasked,
    provider: 'email',
    firebaseUid: gwRes.account.firebaseUid || fbAttempt.user?.uid || null,
    supabaseBacked: Boolean(gwRes.account.supabaseBacked),
    lastSignedInAt: Date.now(),
  };

  saveAuthSession(session);

  // Immediately AES-256 encrypt & sync all user data to Supabase (+ Firebase if authenticated)
  const syncReport = await syncDualEncryptedVault({
    ...params.localData,
    heroName: name,
    heroEmail: email,
    allUserData: {
      ...(params.localData.allUserData || {}),
      userName: name,
      userEmail: email,
    },
  });

  return {
    session,
    restoredBundle: null,
    restoredSource: null,
    syncReport,
    firebaseEmailConsoleNotice: Boolean(fbAttempt.notEnabledInConsole),
  };
}

export async function signInWithEmailAndSyncAll(params: {
  email: string;
  password: string;
  localData: SyncPayloadInput;
}): Promise<AuthSyncOutcome> {
  const email = params.email.trim().toLowerCase();

  const fbAttempt = await signInWithFirebaseEmail(email, params.password).catch(() => ({
    user: null,
    notEnabledInConsole: true,
  }));

  const gwRes = await sendEncryptedApiCall<any>(
    'AUTH_SIGNIN',
    {
      email,
      password: params.password,
    },
    12000
  );

  if (gwRes?.status !== 'success' || !gwRes?.account) {
    throw new Error('Invalid email or password.');
  }

  const session: AuthAccountSession = {
    identityHash: gwRes.account.identityHash,
    name: gwRes.account.name || params.localData.heroName || 'Hero',
    email: gwRes.account.email || email,
    emailMasked: gwRes.account.emailMasked,
    provider: 'email',
    firebaseUid: gwRes.account.firebaseUid || fbAttempt.user?.uid || null,
    supabaseBacked: Boolean(gwRes.account.supabaseBacked),
    lastSignedInAt: Date.now(),
  };

  saveAuthSession(session);

  // Restore all AES-256 encrypted user data from Firebase / Supabase / Gateway
  const restored = await restoreDualEncryptedVault({
    heroId: params.localData.heroId,
    heroEmail: email,
  });

  return {
    session,
    restoredBundle: restored.bundle,
    restoredSource: restored.source,
    syncReport: null,
    firebaseEmailConsoleNotice: Boolean(fbAttempt.notEnabledInConsole),
  };
}

export async function signOutAllAccounts(): Promise<void> {
  saveAuthSession(null);
  try {
    await signOutFirebase();
  } catch {
    // Non-fatal if already signed out
  }
}
