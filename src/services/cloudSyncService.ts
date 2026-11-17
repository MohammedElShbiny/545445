import { DailyReading, HistoryEntry } from '../types';
import { sendEncryptedApiCall } from '../lib/secureApi';
import { secureStorage } from '../lib/storage';
import {
  AllHeroUserData,
  syncDualEncryptedVault,
  restoreDualEncryptedVault,
  DualSyncStatusReport,
} from '../lib/dualCloudSync';

export interface CloudSyncResult {
  success: boolean;
  syncedCount: number;
  totalStored?: number;
  serverTimestamp?: number;
  lastSyncTime?: number;
  message?: string;
  error?: string;
  dualReport?: DualSyncStatusReport;
}

let lastSyncedSignature: string = '';

function computeReadingsSignature(readings: DailyReading[], historyCount = 0): string {
  try {
    return `${readings.length}_h${historyCount}_${readings.map(r => `${r.id || ''}:${r.date || ''}:${r.beforeBreakfast || ''}:${r.afterBreakfast2h || ''}:${r.beforeLunch || ''}:${r.afterLunch2h || ''}:${r.beforeDinner || ''}:${r.afterDinner2h || ''}:${(r.extraReadings || []).length}`).join('|')}`;
  } catch {
    return `${readings.length}_${Date.now()}`;
  }
}

/**
 * Synchronizes local daily readings and AES-256 encrypted user profile & settings across
 * Firebase Firestore, Supabase, and the hidden encrypted gateway tunnel.
 */
export async function syncDailyReadingsWithRemote(
  readings: DailyReading[],
  options: {
    heroId?: string;
    heroName?: string;
    heroEmail?: string;
    age?: string;
    allUserData?: Partial<AllHeroUserData>;
    history?: HistoryEntry[];
    force?: boolean;
    hideDirectRequests?: boolean;
  } = {}
): Promise<CloudSyncResult> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return {
      success: false,
      syncedCount: 0,
      error: 'NO_INTERNET',
      message: 'Cannot sync while offline. Readings are queued locally.'
    };
  }

  const hasProfileOrHistory =
    Boolean(options.allUserData) || (Array.isArray(options.history) && options.history.length > 0);
  if ((!readings || readings.length === 0) && !hasProfileOrHistory && !options.force) {
    return {
      success: true,
      syncedCount: 0,
      message: 'No readings to sync.'
    };
  }

  const currentSignature = computeReadingsSignature(readings || [], options.history?.length || 0);
  if (!options.force && currentSignature === lastSyncedSignature) {
    const savedTime = Number(secureStorage.getItem('hero_last_remote_sync_time') || Date.now());
    return {
      success: true,
      syncedCount: readings.length,
      lastSyncTime: savedTime,
      message: 'Readings are already up to date with dual cloud databases.'
    };
  }

  try {
    const heroId = options.heroId || secureStorage.getItem('hero_active_id') || 'default_hero';
    const heroName = options.heroName || secureStorage.getItem('hero_child_name') || secureStorage.getItem('hero_name') || 'Hero';
    const heroEmail = options.heroEmail || secureStorage.getItem('hero_secret_email') || '';

    const payload = {
      heroId,
      readings,
      clientTimestamp: Date.now()
    };

    const [gatewayResponse, dualReport] = await Promise.all([
      readings.length > 0
        ? sendEncryptedApiCall<any>('SYNC_GLUCOSE_READINGS', payload, 15000).catch(() => null)
        : Promise.resolve(null),
      syncDualEncryptedVault({
        heroId,
        heroName,
        heroEmail,
        age: options.age,
        allUserData: options.allUserData,
        readings,
        history: options.history,
        hideDirectRequests: options.hideDirectRequests,
      }).catch(() => null),
    ]);

    const now = Date.now();
    const anySynced =
      (gatewayResponse && gatewayResponse.status === 'success') ||
      Boolean(dualReport?.anySuccess);

    if (anySynced) {
      lastSyncedSignature = currentSignature;
      secureStorage.setItem('hero_last_remote_sync_time', now.toString());
      if (dualReport) {
        secureStorage.setItem('hero_last_dual_report', JSON.stringify(dualReport));
      }

      return {
        success: true,
        syncedCount: gatewayResponse?.syncedCount || readings.length,
        totalStored: gatewayResponse?.totalStored || readings.length,
        serverTimestamp: gatewayResponse?.serverTimestamp || now,
        lastSyncTime: now,
        dualReport: dualReport || undefined,
        message:
          gatewayResponse?.message ||
          `Synchronized ${readings.length} AES-256 encrypted records across cloud backends.`
      };
    }

    return {
      success: false,
      syncedCount: 0,
      error: gatewayResponse?.error || 'FAILED_SYNC',
      message: 'Failed to receive sync confirmation from cloud backends.'
    };
  } catch (err: any) {
    console.warn('[CloudSync] Remote sync error:', err);
    return {
      success: false,
      syncedCount: 0,
      error: err?.message || 'NETWORK_ERROR',
      message: 'Network error while contacting cloud databases.'
    };
  }
}

/**
 * Fetches remote daily readings using Firebase -> Supabase -> Encrypted Gateway failover.
 */
export async function fetchRemoteDailyReadings(heroId?: string, heroEmail?: string): Promise<DailyReading[] | null> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return null;
  }

  try {
    const targetHeroId = heroId || secureStorage.getItem('hero_active_id') || 'default_hero';
    const vaultRes = await restoreDualEncryptedVault({
      heroId: targetHeroId,
      heroEmail: heroEmail || secureStorage.getItem('hero_secret_email') || '',
    });
    if (vaultRes.bundle && Array.isArray(vaultRes.bundle.readings) && vaultRes.bundle.readings.length > 0) {
      return vaultRes.bundle.readings;
    }

    const response = await sendEncryptedApiCall<any>('FETCH_REMOTE_GLUCOSE_READINGS', { heroId: targetHeroId }, 15000);
    if (response && response.status === 'success' && Array.isArray(response.readings)) {
      return response.readings;
    }
    return null;
  } catch (err) {
    console.warn('[CloudSync] Failed to fetch remote readings:', err);
    return null;
  }
}

/**
 * Returns the timestamp of the last successful remote sync.
 */
export function getLastRemoteSyncTimestamp(): number | null {
  const saved = secureStorage.getItem('hero_last_remote_sync_time');
  return saved ? Number(saved) : null;
}
