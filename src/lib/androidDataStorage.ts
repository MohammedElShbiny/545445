import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Capacitor } from '@capacitor/core';

const LOGS_FILE_NAME = 'hero_sugar_daily_readings.json';
const BACKUP_FILE_NAME = 'hero_sugar_app_data.json';

/**
 * Saves daily glucose readings directly to Android's private data folder (/data/user/0/<pkg>/files/hero_sugar_daily_readings.json).
 */
export async function saveReadingsToAndroidDataFolder(readings: any[]): Promise<boolean> {
  const json = JSON.stringify(readings, null, 2);
  
  // Always update localStorage
  try {
    localStorage.setItem('hero_readings', JSON.stringify(readings));
  } catch (e) {
    console.error('localStorage error:', e);
  }

  // If on native platform (Android/iOS), write directly to Directory.Data
  if (Capacitor.isNativePlatform()) {
    try {
      await Filesystem.writeFile({
        path: LOGS_FILE_NAME,
        data: json,
        directory: Directory.Data,
        encoding: Encoding.UTF8,
      });
      console.log('Successfully saved glucose logs to Android Data Folder:', LOGS_FILE_NAME);
      return true;
    } catch (err) {
      console.error('Error writing to Directory.Data, attempting Directory.Documents fallback:', err);
      try {
        await Filesystem.writeFile({
          path: LOGS_FILE_NAME,
          data: json,
          directory: Directory.Documents,
          encoding: Encoding.UTF8,
        });
        return true;
      } catch (err2) {
        console.error('Error writing to Directory.Documents:', err2);
      }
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
      const fileResult = await Filesystem.readFile({
        path: LOGS_FILE_NAME,
        directory: Directory.Data,
        encoding: Encoding.UTF8,
      });
      if (fileResult.data) {
        const parsed = JSON.parse(fileResult.data as string);
        if (Array.isArray(parsed) && parsed.length > 0) {
          console.log('Successfully loaded glucose logs from Android Data Folder:', parsed.length);
          return parsed;
        }
      }
    } catch (err) {
      console.warn('Could not read from Directory.Data, trying Directory.Documents...', err);
      try {
        const fileResult = await Filesystem.readFile({
          path: LOGS_FILE_NAME,
          directory: Directory.Documents,
          encoding: Encoding.UTF8,
        });
        if (fileResult.data) {
          const parsed = JSON.parse(fileResult.data as string);
          if (Array.isArray(parsed) && parsed.length > 0) {
            return parsed;
          }
        }
      } catch (e) {
        console.warn('No saved log file found in Documents either.');
      }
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
      await Filesystem.writeFile({
        path: BACKUP_FILE_NAME,
        data: json,
        directory: Directory.Data,
        encoding: Encoding.UTF8,
      });
      return true;
    } catch (e) {
      console.error('Error saving app data to Android Data Folder:', e);
    }
  }
  return false;
}
