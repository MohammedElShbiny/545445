import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Capacitor } from '@capacitor/core';

const LOGS_FILE_NAME = 'hero_sugar_daily_readings.json';
const BACKUP_FILE_NAME = 'hero_sugar_app_data.json';

/**
 * Saves daily glucose readings directly to Android's private data folder (/data/user/0/<pkg>/files/hero_sugar_daily_readings.json).
 */
export async function saveReadingsToAndroidDataFolder(readings: any[]): Promise<boolean> {
  const json = JSON.stringify(readings, null, 2);
  
  // Always update localStorage first
  try {
    localStorage.setItem('hero_readings', JSON.stringify(readings));
  } catch (e) {
    console.error('localStorage error:', e);
  }

  // If on native platform (Android/iOS), write directly to Directory.Data
  if (Capacitor.isNativePlatform()) {
    try {
      if (Filesystem && typeof Filesystem.writeFile === 'function') {
        await Filesystem.writeFile({
          path: LOGS_FILE_NAME,
          data: json,
          directory: Directory.Data,
          encoding: Encoding.UTF8,
        }).catch(async () => {
          await Filesystem.writeFile({
            path: LOGS_FILE_NAME,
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
 * Loads daily glucose readings from Android's private data folder.
 */
export async function loadReadingsFromAndroidDataFolder(): Promise<any[] | null> {
  if (Capacitor.isNativePlatform()) {
    try {
      if (Filesystem && typeof Filesystem.readFile === 'function') {
        const fileResult = await Filesystem.readFile({
          path: LOGS_FILE_NAME,
          directory: Directory.Data,
          encoding: Encoding.UTF8,
        }).catch(async () => {
          return await Filesystem.readFile({
            path: LOGS_FILE_NAME,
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

  // Fallback to localStorage
  try {
    const local = localStorage.getItem('hero_readings');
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
