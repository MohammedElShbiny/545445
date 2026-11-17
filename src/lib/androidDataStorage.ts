import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Capacitor } from '@capacitor/core';

const LOGS_FILE_NAME = 'hero_sugar_daily_readings.json';
const BACKUP_FILE_NAME = 'hero_sugar_app_data.json';

function getScopedLogsFileName(heroId?: string | null): string {
  if (heroId && heroId.trim()) {
    const safeId = heroId.replace(/[^a-zA-Z0-9_-]/g, '_');
    return `hero_sugar_daily_readings_${safeId}.json`;
  }
  return LOGS_FILE_NAME;
}

function getScopedStorageKey(heroId?: string | null): string {
  if (heroId && heroId.trim()) {
    return `hero_readings_${heroId.trim()}`;
  }
  return 'hero_readings';
}

/**
 * Saves daily glucose readings directly to Android's private data folder scoped per heroId.
 */
export async function saveReadingsToAndroidDataFolder(readings: any[], heroId?: string | null): Promise<boolean> {
  const json = JSON.stringify(readings, null, 2);
  const storageKey = getScopedStorageKey(heroId);
  const fileName = getScopedLogsFileName(heroId);
  
  // Always update hero-scoped localStorage first
  try {
    localStorage.setItem(storageKey, JSON.stringify(readings));
  } catch (e) {
    console.error('localStorage error:', e);
  }

  // If on native platform (Android/iOS), write directly to Directory.Data
  if (Capacitor.isNativePlatform()) {
    try {
      if (Filesystem && typeof Filesystem.writeFile === 'function') {
        await Filesystem.writeFile({
          path: fileName,
          data: json,
          directory: Directory.Data,
          encoding: Encoding.UTF8,
        }).catch(async () => {
          await Filesystem.writeFile({
            path: fileName,
            data: json,
            directory: Directory.Documents,
            encoding: Encoding.UTF8,
          }).catch(() => null);
        });
        return true;
      }
    } catch (err) {
      console.warn('Native filesystem write skipped/failed:', err);
    }
  }
  return false;
}

/**
 * Loads daily glucose readings from Android's private data folder strictly scoped per heroId.
 */
export async function loadReadingsFromAndroidDataFolder(heroId?: string | null): Promise<any[] | null> {
  const storageKey = getScopedStorageKey(heroId);
  const fileName = getScopedLogsFileName(heroId);

  if (Capacitor.isNativePlatform()) {
    try {
      if (Filesystem && typeof Filesystem.readFile === 'function') {
        const fileResult = await Filesystem.readFile({
          path: fileName,
          directory: Directory.Data,
          encoding: Encoding.UTF8,
        }).catch(async () => {
          return await Filesystem.readFile({
            path: fileName,
            directory: Directory.Documents,
            encoding: Encoding.UTF8,
          }).catch(() => null);
        });

        if (fileResult && fileResult.data) {
          const parsed = JSON.parse(fileResult.data as string);
          if (Array.isArray(parsed) && parsed.length > 0) {
            return parsed;
          }
        }
      }
    } catch (err) {
      console.warn('Native filesystem read skipped/failed:', err);
    }
  }

  // Fallback strictly to hero-scoped localStorage
  try {
    const local = localStorage.getItem(storageKey);
    if (local) {
      return JSON.parse(local);
    }
  } catch (e) {
    console.error('localStorage read error:', e);
  }
  return null;
}

/**
 * Saves complete app state backup to Android's data folder.
 */
export async function saveAppDataToAndroidDataFolder(appData: any): Promise<boolean> {
  const json = JSON.stringify(appData, null, 2);
  if (Capacitor.isNativePlatform()) {
    try {
      if (Filesystem && typeof Filesystem.writeFile === 'function') {
        await Filesystem.writeFile({
          path: BACKUP_FILE_NAME,
          data: json,
          directory: Directory.Data,
          encoding: Encoding.UTF8,
        }).catch(() => null);
        return true;
      }
    } catch (e) {
      console.warn('Native backup skipped/failed:', e);
    }
  }
  return false;
}
