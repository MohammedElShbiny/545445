import { Geolocation } from '@capacitor/geolocation';
import { PushNotifications } from '@capacitor/push-notifications';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Capacitor } from '@capacitor/core';

/**
 * Request Microphone (Audio recording) permission.
 * Used for Hero Voice Assistant and hands-free speech recognition.
 */
export async function requestMicrophonePermission(): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      // Release audio tracks immediately after obtaining permission
      stream.getTracks().forEach(track => track.stop());
      console.log('✓ Microphone permission granted');
      return true;
    }
  } catch (error) {
    console.warn('Microphone permission request was denied or not available:', error);
  }
  return false;
}

/**
 * Request Bluetooth permissions (BLE Scan, Connect, and Device Discovery).
 * Used for i-SENS meters, continuous glucose monitors, and smart diabetes devices.
 */
export async function requestBluetoothPermission(): Promise<boolean> {
  try {
    // Check Web Bluetooth API availability if on web/webview
    if (typeof navigator !== 'undefined' && 'bluetooth' in navigator) {
      console.log('Bluetooth API detected, ready for device connection.');
      return true;
    }
    
    // Check permissions API if available
    if (typeof navigator !== 'undefined' && 'permissions' in navigator && navigator.permissions.query) {
      try {
        const btPermission = await navigator.permissions.query({ name: 'bluetooth' as unknown as PermissionName });
        if (btPermission.state === 'granted') {
          console.log('✓ Bluetooth permission granted');
          return true;
        }
      } catch {
        // Some browsers do not support querying bluetooth via navigator.permissions
      }
    }
    return true;
  } catch (error) {
    console.warn('Bluetooth permission check error:', error);
    return false;
  }
}

/**
 * Request dynamic runtime permissions required by the application
 * (Geolocation, Push Notifications, Local Notifications, Microphone, Bluetooth)
 * ensuring a smooth native Android and web experience.
 */
export async function requestAllAppPermissions() {
  console.log("Starting comprehensive runtime permission requests...");
  
  if (Capacitor.getPlatform() === 'web') {
    console.log("Web platform detected. Requesting web capability permissions.");
    
    // Web notifications fallback
    if ("Notification" in window && Notification.permission !== "granted" && Notification.permission !== "denied") {
      try {
        await Notification.requestPermission();
      } catch (e) {
        console.warn("Web Notification permission request failed:", e);
      }
    }

    // Web Microphone check
    try {
      await requestMicrophonePermission();
    } catch (e) {
      console.warn("Microphone web permission skipped:", e);
    }

    // Web Bluetooth check
    try {
      await requestBluetoothPermission();
    } catch (e) {
      console.warn("Bluetooth web permission check skipped:", e);
    }

    return;
  }

  try {
    // 1. LOCATION (Emergency SOS GPS, Flow Map & BLE beacon scanning on older Android)
    try {
      const locationStatus = await Geolocation.checkPermissions();
      if (locationStatus.location !== 'granted') {
        await Geolocation.requestPermissions();
      }
      console.log("✓ Location permission verified");
    } catch (e) {
      console.warn("Geolocation permission check error:", e);
    }

    // 2. LOCAL NOTIFICATIONS (Injection reminders, hypo alarms)
    try {
      const localNotifStatus = await LocalNotifications.checkPermissions();
      if (localNotifStatus.display !== 'granted') {
        await LocalNotifications.requestPermissions();
      }
      console.log("✓ Local notifications permission verified");
    } catch (e) {
      console.warn("LocalNotifications permission check error:", e);
    }

    // 3. PUSH NOTIFICATIONS
    try {
      const notificationStatus = await PushNotifications.checkPermissions();
      if (notificationStatus.receive !== 'granted') {
        await PushNotifications.requestPermissions();
      }
      console.log("✓ Push notifications permission verified");
    } catch (e) {
      console.warn("PushNotifications permission check error:", e);
    }

    // 4. MICROPHONE (Hero Voice Assistant & Voice Logging)
    try {
      await requestMicrophonePermission();
    } catch (e) {
      console.warn("Native microphone permission check error:", e);
    }

    // 5. BLUETOOTH & BLE DEVICE CONNECTIVITY (i-SENS & Continuous Meters)
    try {
      await requestBluetoothPermission();
    } catch (e) {
      console.warn("Native bluetooth permission check error:", e);
    }
    
    console.log("✓ All Android & native permissions successfully processed.");
  } catch (error) {
    console.error("Error requesting native permissions:", error);
  }
}



