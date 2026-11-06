import { DailyReading } from '../types';
import { sendEncryptedApiCall } from '../lib/secureApi';
import { secureStorage } from '../lib/storage';

export interface CloudSyncResult {
  success: boolean;
  syncedCount: number;
  totalStored?: number;
  serverTimestamp?: number;
  lastSyncTime?: number;
  message?: string;
  error?: string;
}

let lastSyncedSignature: string = '';

function computeReadingsSignature(readings: DailyReading[]): string {
  try {
    return `${readings.length}_${readings.map(r => `${r.id || ''}:${r.date || ''}:${r.beforeBreakfast || ''}:${r.afterBreakfast2h || ''}:${r.beforeLunch || ''}:${r.afterLunch2h || ''}:${r.beforeDinner || ''}:${r.afterDinner2h || ''}:${(r.extraReadings || []).length}`).join('|')}`;
  } catch {
    return `${readings.length}_${Date.now()}`;
  }
}

/**
 * Synchronizes local daily readings with the remote database through the secure encrypted gateway.
 */
export async function syncDailyReadingsWithRemote(
  readings: DailyReading[],
  options: { heroId?: string; force?: boolean } = {}
): Promise<CloudSyncResult> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return {
      success: false,
      syncedCount: 0,
      error: 'NO_INTERNET',
      message: 'Cannot sync while offline. Readings are queued locally.'
    };
  }

  if (!readings || readings.length === 0) {
    return {
      success: true,
      syncedCount: 0,
      message: 'No readings to sync.'
    };
  }

  const currentSignature = computeReadingsSignature(readings);
  if (!options.force && currentSignature === lastSyncedSignature) {
    const savedTime = Number(secureStorage.getItem('hero_last_remote_sync_time') || Date.now());
    return {
      success: true,
      syncedCount: readings.length,
      lastSyncTime: savedTime,
      message: 'Readings are already up to date with remote database.'
    };
  }

  try {
    const heroId = options.heroId || secureStorage.getItem('hero_active_id') || 'default_hero';
    const payload = {
      heroId,
      readings,
      clientTimestamp: Date.now()
    };

    const response = await sendEncryptedApiCall<any>('SYNC_GLUCOSE_READINGS', payload, 15000);

    if (response && response.status === 'success') {
      const now = Date.now();
      lastSyncedSignature = currentSignature;
      secureStorage.setItem('hero_last_remote_sync_time', now.toString());

      return {
        success: true,
        syncedCount: response.syncedCount || readings.length,
        totalStored: response.totalStored,
        serverTimestamp: response.serverTimestamp || now,
        lastSyncTime: now,
        message: response.message || `Successfully synchronized ${readings.length} records with remote database.`
      };
    } else {
      return {
        success: false,
        syncedCount: 0,
        error: response?.error || 'FAILED_SYNC',
        message: 'Failed to receive sync confirmation from remote database.'
      };
    }
  } catch (err: any) {
    console.warn('[CloudSync] Remote sync error:', err);
    return {
      success: false,
      syncedCount: 0,
      error: err?.message || 'NETWORK_ERROR',
      message: 'Network error while contacting remote database.'
    };
  }
}

/**
 * Fetches remote daily readings for cloud recovery.
 */
export async function fetchRemoteDailyReadings(heroId?: string): Promise<DailyReading[] | null> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return null;
  }

  try {
    const targetHeroId = heroId || secureStorage.getItem('hero_active_id') || 'default_hero';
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
