import {
  auth,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import {
  encryptUserDataAes256,
  decryptUserDataAes256,
  EncryptedPackage,
} from './secureCrypto';
import { sendEncryptedApiCall } from './secureApi';
import { secureStorage } from './storage';
import { DailyReading, HistoryEntry } from '../types';

const IDENTITY_PEPPER = 'HERO_SUGAR_HMAC_SALT_2026_PRIVATE_VAULT';

export type BackendSyncState = 'synced' | 'failed' | 'unauthenticated' | 'setup_needed' | 'skipped';

let serverSyncQueue: Promise<any> = Promise.resolve();

export interface DualSyncStatusReport {
  identityHash: string;
  firebase: BackendSyncState;
  supabase: BackendSyncState;
  gateway: BackendSyncState;
  encryption: 'AES-256-GCM';
  serverProxied: true;
  anySuccess: boolean;
  timestamp: number;
  supabaseNote?: string;
}

export interface SecretHeroProfile {
  name: string;
  email: string;
  heroId: string;
  age?: string;
  gender?: 'male' | 'female';
  weight?: number | '';
  provider?: string;
  updatedAt: number;
}

export interface AllHeroUserData {
  userName?: string;
  userEmail?: string;
  userAge?: number | '';
  userGender?: 'male' | 'female';
  userWeight?: number | '';
  userImage?: string | null;
  birthYear?: number | '';
  birthMonth?: number | '';
  birthDay?: number | '';
  lastCelebratedYear?: number;
  icRatio?: number;
  isfFactor?: number;
  breakfastIc?: number;
  lunchIc?: number;
  dinnerIc?: number;
  snackIc?: number;
  maxDailyDose?: number | '';
  degludecTime?: string;
  emergencyPhones?: string[];
  allergies?: string;
  childHeight?: number | '';
  childHeartStatus?: 'normal' | 'pending' | 'checked';
  childStomachStatus?: 'normal' | 'pending' | 'celiac_tested';
  childPhysicalNotes?: string;
  userFoods?: any[];
  heroesList?: any[];
  activeHeroId?: string | null;
  unlockedAchievements?: string[];
  diabetesStartDate?: string;
  language?: string;
  darkMode?: boolean;
}

export interface EncryptedVaultBundle {
  version?: number;
  encryption?: 'AES-256-GCM';
  profile: SecretHeroProfile;
  allUserData?: AllHeroUserData;
  readings: DailyReading[];
  history?: HistoryEntry[];
  updatedAt: number;
}

/**
 * Generates a deterministic 64-char lowercase SHA-256 hex digest from user identity
 * (e.g. Gmail or heroId) so raw email/name never appears in database lookup keys.
 */
export async function hashIdentity(rawIdentifier: string): Promise<string> {
  const normalized = (rawIdentifier || 'anonymous_hero').trim().toLowerCase();
  const encoder = new TextEncoder();
  const data = encoder.encode(`${IDENTITY_PEPPER}::${normalized}`);
  const digest = await crypto.subtle.digest('SHA-256', data as unknown as BufferSource);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function packCiphertext(pkg: EncryptedPackage, maxLen: number): string {
  const serialized = JSON.stringify(pkg);
  if (serialized.length > maxLen) {
    throw new Error(`Encrypted payload exceeds schema limit (${serialized.length} > ${maxLen})`);
  }
  return serialized;
}

function unpackCiphertext(raw: string): EncryptedPackage | null {
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.iv === 'string' && typeof parsed.payload === 'string') {
      return parsed as EncryptedPackage;
    }
    return null;
  } catch {
    return null;
  }
}

export function buildLocalUserDataSnapshot(overrides: Partial<AllHeroUserData> = {}): AllHeroUserData {
  const safeParseJson = <T,>(raw: string | null, fallback: T): T => {
    if (!raw) return fallback;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
  };
  const safeNum = (raw: string | null): number | '' => {
    if (raw === null || raw === '') return '';
    const n = Number(raw);
    return Number.isFinite(n) ? n : '';
  };

  const cHealth = safeParseJson<any>(secureStorage.getItem('hero_child_health_check'), {});
  const heroes = secureStorage.getJson('family_heroes_list', []) as any[];
  const storedAchievements = safeParseJson<string[]>(secureStorage.getItem('hero_unlocked_achievements'), []);
  const storedFoods = safeParseJson<any[]>(secureStorage.getItem('hero_user_foods'), []);
  const storedPhones = safeParseJson<string[]>(secureStorage.getItem('hero_emergency_phone'), []);

  const base: AllHeroUserData = {
    userName: secureStorage.getItem('hero_name') || secureStorage.getItem('hero_child_name') || undefined,
    userEmail: secureStorage.getItem('hero_secret_email') || undefined,
    userAge: safeNum(secureStorage.getItem('hero_age')),
    userGender: (secureStorage.getItem('hero_gender') as 'male' | 'female') || 'male',
    userWeight: safeNum(secureStorage.getItem('hero_weight')),
    userImage: secureStorage.getItem('hero_image') || null,
    birthYear: safeNum(secureStorage.getItem('hero_birth_year')),
    birthMonth: safeNum(secureStorage.getItem('hero_birth_month')),
    birthDay: safeNum(secureStorage.getItem('hero_birth_day')),
    icRatio: Number(secureStorage.getItem('hero_ic')) || undefined,
    maxDailyDose: safeNum(secureStorage.getItem('hero_max_dose')),
    degludecTime: secureStorage.getItem('hero_degludec_time') || undefined,
    emergencyPhones: Array.isArray(storedPhones) ? storedPhones : [],
    allergies: secureStorage.getItem('hero_allergies') || '',
    childHeight: cHealth?.height ?? '',
    childHeartStatus: cHealth?.heartStatus || 'pending',
    childStomachStatus: cHealth?.stomachStatus || 'pending',
    childPhysicalNotes: cHealth?.physicalNotes || '',
    userFoods: Array.isArray(storedFoods) ? storedFoods : [],
    heroesList: Array.isArray(heroes) ? heroes : [],
    activeHeroId: secureStorage.getItem('family_active_hero_id') || secureStorage.getItem('hero_active_id') || null,
    unlockedAchievements: Array.isArray(storedAchievements) ? storedAchievements : [],
    diabetesStartDate: secureStorage.getItem('hero_diabetes_start_date') || undefined,
    language: secureStorage.getItem('hero_lang') || undefined,
    darkMode: secureStorage.getItem('hero_dark_mode') === 'true',
  };

  return {
    ...base,
    ...Object.fromEntries(Object.entries(overrides).filter(([, v]) => v !== undefined)),
  };
}

export const SUPABASE_VAULT_SQL = `create table if not exists public.hero_sync_vault (
  identity_hash text primary key,
  encrypted_profile text not null,
  encrypted_payload text not null,
  record_count integer not null default 0,
  updated_at bigint not null
);
alter table public.hero_sync_vault enable row level security;
create policy "Allow encrypted vault upsert" on public.hero_sync_vault
  for all using (true) with check (true);`;

/**
 * Active-active AES-256-GCM encrypted dual write routed EXCLUSIVELY through server.ts
 * behind the cryptographic fingerprint gate. Zero direct client DB calls to Firebase or Supabase.
 */
export async function syncDualEncryptedVault(params: {
  heroId: string;
  heroName: string;
  heroEmail?: string;
  age?: string;
  allUserData?: Partial<AllHeroUserData>;
  readings: DailyReading[];
  history?: HistoryEntry[];
  hideDirectRequests?: boolean;
}): Promise<DualSyncStatusReport> {
  const now = Date.now();
  const currentUser = auth.currentUser;
  const effectiveEmail = params.heroEmail || currentUser?.email || secureStorage.getItem('hero_secret_email') || '';
  const identitySeed = effectiveEmail || currentUser?.uid || params.heroId || 'default_hero';
  const identityHash = await hashIdentity(identitySeed);

  const mergedUserData = buildLocalUserDataSnapshot({
    userName: params.heroName || currentUser?.displayName || undefined,
    userEmail: effectiveEmail || undefined,
    userAge: params.age !== undefined && params.age !== '' ? Number(params.age) : undefined,
    ...(params.allUserData || {}),
  });

  const secretProfile: SecretHeroProfile = {
    name: (params.heroName || mergedUserData.userName || currentUser?.displayName || 'Hero').slice(0, 120),
    email: effectiveEmail.slice(0, 160),
    heroId: (params.heroId || mergedUserData.activeHeroId || 'default_hero').slice(0, 100),
    age: params.age ?? (mergedUserData.userAge !== undefined ? String(mergedUserData.userAge) : undefined),
    gender: mergedUserData.userGender,
    weight: mergedUserData.userWeight,
    provider: currentUser ? 'google/firebase' : 'account',
    updatedAt: now,
  };

  const encryptedProfilePkg = await encryptUserDataAes256(secretProfile, identityHash);
  const encryptedProfile = packCiphertext(encryptedProfilePkg, 200000);

  const heroesFromSnapshot = Array.isArray(mergedUserData.heroesList) ? mergedUserData.heroesList : [];
  const safeReadings = Array.isArray(params.readings) ? params.readings.slice(-1500) : [];
  const safeHistory = Array.isArray(params.history) ? params.history.slice(-1500) : [];
  const totalHeroReadingsCount = heroesFromSnapshot.reduce((sum: number, h: any) => {
    const cnt = Array.isArray(h?.dailyReadings) ? h.dailyReadings.length : 0;
    return sum + cnt;
  }, 0);

  let vaultBundle: EncryptedVaultBundle = {
    version: 3,
    encryption: 'AES-256-GCM',
    profile: secretProfile,
    allUserData: {
      ...mergedUserData,
      heroesList: heroesFromSnapshot,
    },
    readings: safeReadings,
    history: safeHistory,
    updatedAt: now,
  };

  let encryptedVaultPkg = await encryptUserDataAes256(vaultBundle, identityHash);
  if (JSON.stringify(encryptedVaultPkg).length > 860000 && vaultBundle.allUserData) {
    const compactHeroes = Array.isArray(vaultBundle.allUserData.heroesList)
      ? vaultBundle.allUserData.heroesList.map((h: any) => ({ ...h, image: null }))
      : [];
    vaultBundle = {
      ...vaultBundle,
      allUserData: {
        ...vaultBundle.allUserData,
        userImage: null,
        heroesList: compactHeroes,
      },
    };
    encryptedVaultPkg = await encryptUserDataAes256(vaultBundle, identityHash);
  }

  const encryptedPayload = packCiphertext(encryptedVaultPkg, 900000);
  const recordCount = Math.min(Math.max(safeReadings.length, totalHeroReadingsCount), 50000);

  const executeServerSync = async (): Promise<DualSyncStatusReport> => {
    const firebaseIdToken = currentUser ? await currentUser.getIdToken().catch(() => null) : null;
    const res = await sendEncryptedApiCall<any>(
      'SYNC_ENCRYPTED_VAULT',
      {
        identityHash,
        encryptedProfile,
        encryptedPayload,
        recordCount,
        relayToSupabase: true,
        relayToFirebase: Boolean(currentUser && firebaseIdToken),
        firebaseUid: currentUser?.uid || null,
        firebaseIdToken: firebaseIdToken || null,
        updatedAt: now,
      },
      20000
    );

    if (!res || res.status !== 'success') {
      return {
        identityHash,
        firebase: currentUser ? 'failed' : 'unauthenticated',
        supabase: 'failed',
        gateway: 'failed',
        encryption: 'AES-256-GCM',
        serverProxied: true,
        anySuccess: false,
        timestamp: now,
      };
    }

    if (res.firebasePermissionDenied && currentUser) {
      try {
        handleFirestoreError(
          new Error(res.firebaseError || 'Missing or insufficient permissions.'),
          OperationType.WRITE,
          `users/${currentUser.uid}/syncVault/primary`
        );
      } catch {
        // Structured permission error logged cleanly; Supabase & server vault remain synced
      }
    }

    const firebaseState: BackendSyncState =
      res.firebaseState || (res.firebaseRelayed ? 'synced' : currentUser ? 'failed' : 'unauthenticated');
    const supabaseState: BackendSyncState =
      res.supabaseState || (res.supabaseRelayed ? 'synced' : 'failed');
    const gatewayState: BackendSyncState = res.status === 'success' ? 'synced' : 'failed';

    return {
      identityHash,
      firebase: firebaseState,
      supabase: supabaseState,
      gateway: gatewayState,
      encryption: 'AES-256-GCM',
      serverProxied: true,
      anySuccess: firebaseState === 'synced' || supabaseState === 'synced' || gatewayState === 'synced',
      timestamp: now,
      supabaseNote: res.supabaseNote,
    };
  };

  const queued = serverSyncQueue.then(executeServerSync, executeServerSync);
  serverSyncQueue = queued.catch(() => {});
  return queued;
}

/**
 * Restores and decrypts all user data strictly via server.ts (Firestore REST -> Postgres/Supabase REST -> Gateway failover).
 */
export async function restoreDualEncryptedVault(params: {
  heroId: string;
  heroEmail?: string;
}): Promise<{
  bundle: EncryptedVaultBundle | null;
  source: 'firebase' | 'supabase' | 'gateway' | null;
  identityHash: string;
}> {
  const currentUser = auth.currentUser;
  const effectiveEmail = params.heroEmail || currentUser?.email || secureStorage.getItem('hero_secret_email') || '';
  const identitySeed = effectiveEmail || currentUser?.uid || params.heroId || 'default_hero';
  const identityHash = await hashIdentity(identitySeed);

  try {
    const firebaseIdToken = currentUser ? await currentUser.getIdToken().catch(() => null) : null;
    const res = await sendEncryptedApiCall<any>(
      'FETCH_ENCRYPTED_VAULT',
      {
        identityHash,
        firebaseUid: currentUser?.uid || null,
        firebaseIdToken: firebaseIdToken || null,
      },
      15000
    );

    if (res?.status === 'success' && typeof res.encryptedPayload === 'string') {
      const pkg = unpackCiphertext(res.encryptedPayload);
      if (pkg) {
        const decrypted = await decryptUserDataAes256<EncryptedVaultBundle>(pkg, identityHash);
        if (decrypted && (Array.isArray(decrypted.readings) || decrypted.allUserData || decrypted.profile)) {
          return {
            bundle: decrypted,
            source: (res.source as 'firebase' | 'supabase' | 'gateway') || 'gateway',
            identityHash,
          };
        }
      }
    }
  } catch {
    // Non-fatal fallback
  }

  return { bundle: null, source: null, identityHash };
}
