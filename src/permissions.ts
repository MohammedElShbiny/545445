import { Geolocation } from '@capacitor/geolocation';
import { PushNotifications } from '@capacitor/push-notifications';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Filesystem } from '@capacitor/filesystem';
import { Capacitor } from '@capacitor/core';

export type PermissionKey =
  | 'geolocation'
  | 'localNotifications'
  | 'pushNotifications'
  | 'camera'
  | 'microphone'
  | 'bluetooth'
  | 'storage'
  | 'motion'
  | 'contacts';

export type PermissionStateValue = 'granted' | 'denied' | 'prompt' | 'unsupported';

export interface PermissionEntry {
  key: PermissionKey;
  status: PermissionStateValue;
  labelEn: string;
  labelAr: string;
}

export type AppPermissionsReport = Record<PermissionKey, PermissionEntry>;

const BASE_LABELS: Record<PermissionKey, { labelEn: string; labelAr: string }> = {
  geolocation: {
    labelEn: 'Location & GPS (SOS & Map)',
    labelAr: 'الموقع الجغرافي والخرائط (الطوارئ)',
  },
  localNotifications: {
    labelEn: 'Local Alarms & Reminders',
    labelAr: 'تنبيهات الجرعات والمنبهات المحلية',
  },
  pushNotifications: {
    labelEn: 'Push Notifications',
    labelAr: 'الإشعارات الفورية',
  },
  camera: {
    labelEn: 'Camera (Food & Profile Photos)',
    labelAr: 'الكاميرا (صور الطعام والملف الشخصي)',
  },
  microphone: {
    labelEn: 'Microphone (Speech Search)',
    labelAr: 'الميكروفون (البحث الصوتي عن الطعام)',
  },
  bluetooth: {
    labelEn: 'Bluetooth / BLE (Glucose Meters)',
    labelAr: 'البلوتوث (ربط أجهزة قياس السكر)',
  },
  storage: {
    labelEn: 'Persistent Storage & Backups',
    labelAr: 'التخزين الآمن والنسخ الاحتياطي',
  },
  motion: {
    labelEn: 'Motion & Activity Sensors',
    labelAr: 'مستشعرات الحركة والنشاط البدني',
  },
  contacts: {
    labelEn: 'Contacts (Emergency Import)',
    labelAr: 'جهات الاتصال (استيراد أرقام الطوارئ)',
  },
};

function makeEntry(key: PermissionKey, status: PermissionStateValue): PermissionEntry {
  return {
    key,
    status,
    labelEn: BASE_LABELS[key].labelEn,
    labelAr: BASE_LABELS[key].labelAr,
  };
}

function normalizeState(raw?: string | null): PermissionStateValue {
  if (!raw) return 'prompt';
  const v = raw.toLowerCase();
  if (v === 'granted') return 'granted';
  if (v === 'denied') return 'denied';
  if (v === 'prompt' || v === 'prompt-with-rationale') return 'prompt';
  return 'prompt';
}

/**
 * Request Camera permission (for nutrition photo capture and avatar selection).
 */
export async function requestCameraPermission(): Promise<PermissionStateValue> {
  try {
    if (typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      stream.getTracks().forEach((track) => track.stop());
      return 'granted';
    }
    return 'unsupported';
  } catch (err: any) {
    if (err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError') {
      return 'denied';
    }
    return 'prompt';
  }
}

/**
 * Request Microphone permission (used only for speech-to-text food search if initiated).
 */
export async function requestMicrophonePermission(): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((track) => track.stop());
      return true;
    }
  } catch {
    // Non-fatal
  }
  return false;
}

/**
 * Request Bluetooth permissions (BLE Scan, Connect, and Device Discovery).
 * Used for i-SENS meters, continuous glucose monitors, and smart diabetes devices.
 */
export async function requestBluetoothPermission(): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && 'permissions' in navigator && navigator.permissions.query) {
      try {
        const btPermission = await navigator.permissions.query({
          name: 'bluetooth' as unknown as PermissionName,
        });
        if (btPermission.state === 'granted') {
          return true;
        }
      } catch {
        // Browsers often restrict querying bluetooth permission directly
      }
    }
    if (typeof navigator !== 'undefined' && 'bluetooth' in navigator) {
      return true;
    }
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

/**
 * Request Geolocation permission (for Emergency SOS GPS coordinates, Flow Maps, and BLE scanning).
 */
export async function requestGeolocationPermission(): Promise<PermissionStateValue> {
  if (Capacitor.getPlatform() !== 'web') {
    try {
      const current = await Geolocation.checkPermissions();
      if (current.location === 'granted') return 'granted';
      const requested = await Geolocation.requestPermissions();
      return normalizeState(requested.location);
    } catch {
      return 'prompt';
    }
  }

  if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
    return 'unsupported';
  }

  try {
    if ('permissions' in navigator && navigator.permissions.query) {
      const res = await navigator.permissions.query({ name: 'geolocation' });
      if (res.state === 'granted') return 'granted';
      if (res.state === 'denied') return 'denied';
    }
  } catch {
    // Continue to active prompt below
  }

  return await new Promise<PermissionStateValue>((resolve) => {
    const timer = setTimeout(() => resolve('prompt'), 5000);
    navigator.geolocation.getCurrentPosition(
      () => {
        clearTimeout(timer);
        resolve('granted');
      },
      (err) => {
        clearTimeout(timer);
        if (err.code === err.PERMISSION_DENIED) {
          resolve('denied');
        } else {
          resolve('prompt');
        }
      },
      { timeout: 4500, maximumAge: 60000 }
    );
  });
}

/**
 * Request Persistent Storage / Filesystem permission (Android data folder + encrypted offline cache).
 */
export async function requestStoragePermission(): Promise<PermissionStateValue> {
  if (Capacitor.getPlatform() !== 'web') {
    try {
      const check = await Filesystem.checkPermissions();
      if (check.publicStorage === 'granted') return 'granted';
      const req = await Filesystem.requestPermissions();
      return normalizeState(req.publicStorage);
    } catch {
      return 'prompt';
    }
  }

  try {
    if (typeof navigator !== 'undefined' && navigator.storage?.persist) {
      const persisted = await navigator.storage.persist();
      return persisted ? 'granted' : 'prompt';
    }
    return typeof localStorage !== 'undefined' ? 'granted' : 'unsupported';
  } catch {
    return 'prompt';
  }
}

/**
 * Request Motion / Activity Sensor permission (step counting & physical activity telemetry).
 */
export async function requestMotionPermission(): Promise<PermissionStateValue> {
  try {
    const DME = (typeof window !== 'undefined' ? (window as any).DeviceMotionEvent : null);
    if (DME && typeof DME.requestPermission === 'function') {
      const result = await DME.requestPermission();
      return normalizeState(result);
    }
    if (typeof navigator !== 'undefined' && 'permissions' in navigator && navigator.permissions.query) {
      try {
        const res = await navigator.permissions.query({
          name: 'accelerometer' as unknown as PermissionName,
        });
        return normalizeState(res.state);
      } catch {
        // Fallback below
      }
    }
    return typeof window !== 'undefined' && 'DeviceMotionEvent' in window ? 'granted' : 'unsupported';
  } catch {
    return 'prompt';
  }
}

/**
 * Non-intrusive inspection of current permission states without triggering browser prompts.
 */
export async function checkAppPermissionsStatus(): Promise<AppPermissionsReport> {
  const report: AppPermissionsReport = {
    geolocation: makeEntry('geolocation', 'prompt'),
    localNotifications: makeEntry('localNotifications', 'prompt'),
    pushNotifications: makeEntry('pushNotifications', 'prompt'),
    camera: makeEntry('camera', 'prompt'),
    microphone: makeEntry('microphone', 'prompt'),
    bluetooth: makeEntry('bluetooth', 'prompt'),
    storage: makeEntry('storage', 'prompt'),
    motion: makeEntry('motion', 'prompt'),
    contacts: makeEntry(
      'contacts',
      typeof navigator !== 'undefined' && 'contacts' in navigator ? 'granted' : 'unsupported'
    ),
  };

  if (Capacitor.getPlatform() !== 'web') {
    try {
      const loc = await Geolocation.checkPermissions();
      report.geolocation = makeEntry('geolocation', normalizeState(loc.location));
    } catch {
      // ignore
    }
    try {
      const localN = await LocalNotifications.checkPermissions();
      report.localNotifications = makeEntry('localNotifications', normalizeState(localN.display));
    } catch {
      // ignore
    }
    try {
      const pushN = await PushNotifications.checkPermissions();
      report.pushNotifications = makeEntry('pushNotifications', normalizeState(pushN.receive));
    } catch {
      // ignore
    }
    try {
      const fs = await Filesystem.checkPermissions();
      report.storage = makeEntry('storage', normalizeState(fs.publicStorage));
    } catch {
      // ignore
    }
    const btReady = await requestBluetoothPermission();
    report.bluetooth = makeEntry('bluetooth', btReady ? 'granted' : 'prompt');
    report.motion = makeEntry('motion', 'granted');
    return report;
  }

  // Web status inspection
  if (typeof window !== 'undefined' && 'Notification' in window) {
    report.localNotifications = makeEntry(
      'localNotifications',
      Notification.permission === 'default' ? 'prompt' : normalizeState(Notification.permission)
    );
    report.pushNotifications = makeEntry(
      'pushNotifications',
      'PushManager' in window
        ? Notification.permission === 'default'
          ? 'prompt'
          : normalizeState(Notification.permission)
        : 'unsupported'
    );
  } else {
    report.localNotifications = makeEntry('localNotifications', 'unsupported');
    report.pushNotifications = makeEntry('pushNotifications', 'unsupported');
  }

  if (typeof navigator !== 'undefined' && 'permissions' in navigator && navigator.permissions.query) {
    const querySafe = async (name: string): Promise<PermissionStateValue> => {
      try {
        const res = await navigator.permissions.query({ name: name as PermissionName });
        return normalizeState(res.state);
      } catch {
        return 'prompt';
      }
    };
    const [geo, cam, mic] = await Promise.all([
      'geolocation' in navigator ? querySafe('geolocation') : Promise.resolve<PermissionStateValue>('unsupported'),
      navigator.mediaDevices ? querySafe('camera') : Promise.resolve<PermissionStateValue>('unsupported'),
      navigator.mediaDevices ? querySafe('microphone') : Promise.resolve<PermissionStateValue>('unsupported'),
    ]);
    report.geolocation = makeEntry('geolocation', geo);
    report.camera = makeEntry('camera', cam);
    report.microphone = makeEntry('microphone', mic);
  }

  report.bluetooth = makeEntry(
    'bluetooth',
    typeof navigator !== 'undefined' && 'bluetooth' in navigator ? 'granted' : 'unsupported'
  );

  try {
    if (typeof navigator !== 'undefined' && navigator.storage?.persisted) {
      const p = await navigator.storage.persisted();
      report.storage = makeEntry('storage', p ? 'granted' : 'prompt');
    } else {
      report.storage = makeEntry('storage', 'granted');
    }
  } catch {
    report.storage = makeEntry('storage', 'granted');
  }

  report.motion = makeEntry(
    'motion',
    typeof window !== 'undefined' && 'DeviceMotionEvent' in window ? 'granted' : 'unsupported'
  );

  return report;
}

/**
 * Request all runtime permissions required by the application across Native & Web:
 * Geolocation, Local Notifications, Push Notifications, Camera, Microphone, Bluetooth/BLE,
 * Persistent Storage, Motion/Activity Sensors, and Contacts readiness.
 */
export async function requestAllAppPermissions(
  options: { includeMedia?: boolean } = { includeMedia: true }
): Promise<AppPermissionsReport> {
  const report = await checkAppPermissionsStatus();

  if (Capacitor.getPlatform() === 'web') {
    // 1. Notifications (Web Notifications + Push API readiness)
    if (typeof window !== 'undefined' && 'Notification' in window) {
      try {
        const perm =
          Notification.permission === 'granted'
            ? 'granted'
            : await Notification.requestPermission();
        const normalized = perm === 'default' ? 'prompt' : normalizeState(perm);
        report.localNotifications = makeEntry('localNotifications', normalized);
        report.pushNotifications = makeEntry(
          'pushNotifications',
          'PushManager' in window ? normalized : 'unsupported'
        );
      } catch {
        // non-fatal
      }
    }

    // 2. Geolocation (GPS for Emergency SOS & Map)
    try {
      const geoStatus = await requestGeolocationPermission();
      report.geolocation = makeEntry('geolocation', geoStatus);
    } catch {
      // non-fatal
    }

    // 3. Camera & Microphone (when explicitly allowed / user-initiated)
    if (options.includeMedia !== false) {
      try {
        const camStatus = await requestCameraPermission();
        report.camera = makeEntry('camera', camStatus);
      } catch {
        // non-fatal
      }
      try {
        const micOk = await requestMicrophonePermission();
        report.microphone = makeEntry('microphone', micOk ? 'granted' : report.microphone.status);
      } catch {
        // non-fatal
      }
    }

    // 4. Bluetooth / BLE
    try {
      const btOk = await requestBluetoothPermission();
      report.bluetooth = makeEntry('bluetooth', btOk ? 'granted' : 'unsupported');
    } catch {
      // non-fatal
    }

    // 5. Persistent Storage
    try {
      const storageStatus = await requestStoragePermission();
      report.storage = makeEntry('storage', storageStatus);
    } catch {
      // non-fatal
    }

    // 6. Motion & Sensors
    try {
      const motionStatus = await requestMotionPermission();
      report.motion = makeEntry('motion', motionStatus);
    } catch {
      // non-fatal
    }

    return report;
  }

  // Native Capacitor Android / iOS permission flow
  try {
    // 1. Geolocation
    report.geolocation = makeEntry('geolocation', await requestGeolocationPermission());

    // 2. Local Notifications
    try {
      const localStatus = await LocalNotifications.checkPermissions();
      if (localStatus.display !== 'granted') {
        const req = await LocalNotifications.requestPermissions();
        report.localNotifications = makeEntry('localNotifications', normalizeState(req.display));
      } else {
        report.localNotifications = makeEntry('localNotifications', 'granted');
      }
    } catch {
      // non-fatal
    }

    // 3. Push Notifications
    try {
      const pushStatus = await PushNotifications.checkPermissions();
      if (pushStatus.receive !== 'granted') {
        const req = await PushNotifications.requestPermissions();
        report.pushNotifications = makeEntry('pushNotifications', normalizeState(req.receive));
      } else {
        report.pushNotifications = makeEntry('pushNotifications', 'granted');
      }
    } catch {
      // non-fatal
    }

    // 4. Camera & Microphone
    if (options.includeMedia !== false) {
      report.camera = makeEntry('camera', await requestCameraPermission());
      const micOk = await requestMicrophonePermission();
      report.microphone = makeEntry('microphone', micOk ? 'granted' : 'prompt');
    }

    // 5. Bluetooth / BLE
    const btOk = await requestBluetoothPermission();
    report.bluetooth = makeEntry('bluetooth', btOk ? 'granted' : 'prompt');

    // 6. Storage / Filesystem
    report.storage = makeEntry('storage', await requestStoragePermission());

    // 7. Motion / Sensors
    report.motion = makeEntry('motion', await requestMotionPermission());
  } catch (error) {
    console.warn('Native permissions pass encountered a non-fatal notice:', error);
  }

  return report;
}
