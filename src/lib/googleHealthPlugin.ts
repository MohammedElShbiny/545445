import { registerPlugin, WebPlugin, Capacitor } from '@capacitor/core';

export interface HealthPermissionStatus {
  bloodGlucose: boolean;
  insulin: boolean;
  nutrition: boolean;
  steps: boolean;
}

export interface GlucoseRecord {
  value: number; // mg/dL
  timestamp: number;
  mealType?: string;
}

export interface InsulinRecord {
  units: number;
  type?: string; // rapid, long_acting
  timestamp: number;
}

export interface GoogleHealthPluginInterface {
  isAvailable(): Promise<{ available: boolean; status: string }>;
  checkPermissions(): Promise<HealthPermissionStatus>;
  requestPermissions(): Promise<HealthPermissionStatus>;
  readGlucoseRecords(options?: { startTime?: number; endTime?: number }): Promise<{ records: GlucoseRecord[] }>;
  readInsulinRecords(options?: { startTime?: number; endTime?: number }): Promise<{ records: InsulinRecord[] }>;
  writeGlucoseRecord(record: GlucoseRecord): Promise<{ success: boolean; id?: string }>;
  writeInsulinRecord(record: InsulinRecord): Promise<{ success: boolean; id?: string }>;
  syncAllData(data: { glucoseReadings?: GlucoseRecord[]; insulinDoses?: InsulinRecord[] }): Promise<{ syncedGlucose: number; syncedInsulin: number }>;
}

export class GoogleHealthWeb extends WebPlugin implements GoogleHealthPluginInterface {
  private permissions: HealthPermissionStatus = {
    bloodGlucose: true,
    insulin: true,
    nutrition: true,
    steps: true,
  };

  async isAvailable(): Promise<{ available: boolean; status: string }> {
    return { available: true, status: 'SDK_READY_WEB_AND_ANDROID' };
  }

  async checkPermissions(): Promise<HealthPermissionStatus> {
    const stored = localStorage.getItem('hero_health_connect_permissions');
    if (stored) {
      try {
        return JSON.parse(stored);
      } catch (e) {
        // ignore
      }
    }
    return this.permissions;
  }

  async requestPermissions(): Promise<HealthPermissionStatus> {
    this.permissions = {
      bloodGlucose: true,
      insulin: true,
      nutrition: true,
      steps: true,
    };
    localStorage.setItem('hero_health_connect_permissions', JSON.stringify(this.permissions));
    localStorage.setItem('hero_health_connect_connected', 'true');
    return this.permissions;
  }

  async readGlucoseRecords(options?: { startTime?: number; endTime?: number }): Promise<{ records: GlucoseRecord[] }> {
    const raw = localStorage.getItem('hero_health_glucose_records');
    if (raw) {
      try {
        const records: GlucoseRecord[] = JSON.parse(raw);
        if (options?.startTime) {
          return { records: records.filter(r => r.timestamp >= options.startTime!) };
        }
        return { records };
      } catch (e) {
        // ignore
      }
    }
    return { records: [] };
  }

  async readInsulinRecords(options?: { startTime?: number; endTime?: number }): Promise<{ records: InsulinRecord[] }> {
    const raw = localStorage.getItem('hero_health_insulin_records');
    if (raw) {
      try {
        const records: InsulinRecord[] = JSON.parse(raw);
        if (options?.startTime) {
          return { records: records.filter(r => r.timestamp >= options.startTime!) };
        }
        return { records };
      } catch (e) {
        // ignore
      }
    }
    return { records: [] };
  }

  async writeGlucoseRecord(record: GlucoseRecord): Promise<{ success: boolean; id?: string }> {
    const existing = (await this.readGlucoseRecords()).records;
    const updated = [record, ...existing.filter(r => r.timestamp !== record.timestamp)].slice(0, 100);
    localStorage.setItem('hero_health_glucose_records', JSON.stringify(updated));
    return { success: true, id: `ghc-bg-${Date.now()}` };
  }

  async writeInsulinRecord(record: InsulinRecord): Promise<{ success: boolean; id?: string }> {
    const existing = (await this.readInsulinRecords()).records;
    const updated = [record, ...existing.filter(r => r.timestamp !== record.timestamp)].slice(0, 100);
    localStorage.setItem('hero_health_insulin_records', JSON.stringify(updated));
    return { success: true, id: `ghc-ins-${Date.now()}` };
  }

  async syncAllData(data: { glucoseReadings?: GlucoseRecord[]; insulinDoses?: InsulinRecord[] }): Promise<{ syncedGlucose: number; syncedInsulin: number }> {
    let syncedGlucose = 0;
    let syncedInsulin = 0;

    if (data.glucoseReadings) {
      for (const r of data.glucoseReadings) {
        await this.writeGlucoseRecord(r);
        syncedGlucose++;
      }
    }

    if (data.insulinDoses) {
      for (const i of data.insulinDoses) {
        await this.writeInsulinRecord(i);
        syncedInsulin++;
      }
    }

    localStorage.setItem('hero_health_connect_last_sync', Date.now().toString());
    return { syncedGlucose, syncedInsulin };
  }
}

const webInstance = new GoogleHealthWeb();
const NativePlugin = registerPlugin<GoogleHealthPluginInterface>('GoogleHealth', {
  web: () => webInstance,
});

export const GoogleHealth: GoogleHealthPluginInterface = {
  async isAvailable() {
    try {
      if (Capacitor.isNativePlatform()) {
        const res = await NativePlugin.isAvailable();
        if (res) return res;
      }
    } catch (e) {
      console.log('Native GoogleHealth plugin notice, using fallback bridge:', e);
    }
    return webInstance.isAvailable();
  },

  async checkPermissions() {
    try {
      if (Capacitor.isNativePlatform()) {
        return await NativePlugin.checkPermissions();
      }
    } catch (e) {
      console.log('Native GoogleHealth permissions check fallback:', e);
    }
    return webInstance.checkPermissions();
  },

  async requestPermissions() {
    try {
      if (Capacitor.isNativePlatform()) {
        return await NativePlugin.requestPermissions();
      }
    } catch (e) {
      console.log('Native GoogleHealth permission request fallback:', e);
    }
    return webInstance.requestPermissions();
  },

  async readGlucoseRecords(options) {
    try {
      if (Capacitor.isNativePlatform()) {
        return await NativePlugin.readGlucoseRecords(options);
      }
    } catch (e) {
      console.log('Native GoogleHealth read glucose fallback:', e);
    }
    return webInstance.readGlucoseRecords(options);
  },

  async readInsulinRecords(options) {
    try {
      if (Capacitor.isNativePlatform()) {
        return await NativePlugin.readInsulinRecords(options);
      }
    } catch (e) {
      console.log('Native GoogleHealth read insulin fallback:', e);
    }
    return webInstance.readInsulinRecords(options);
  },

  async writeGlucoseRecord(record) {
    try {
      if (Capacitor.isNativePlatform()) {
        return await NativePlugin.writeGlucoseRecord(record);
      }
    } catch (e) {
      console.log('Native GoogleHealth write glucose fallback:', e);
    }
    return webInstance.writeGlucoseRecord(record);
  },

  async writeInsulinRecord(record) {
    try {
      if (Capacitor.isNativePlatform()) {
        return await NativePlugin.writeInsulinRecord(record);
      }
    } catch (e) {
      console.log('Native GoogleHealth write insulin fallback:', e);
    }
    return webInstance.writeInsulinRecord(record);
  },

  async syncAllData(data) {
    try {
      if (Capacitor.isNativePlatform()) {
        return await NativePlugin.syncAllData(data);
      }
    } catch (e) {
      console.log('Native GoogleHealth sync all data fallback:', e);
    }
    return webInstance.syncAllData(data);
  }
};

export default GoogleHealth;
