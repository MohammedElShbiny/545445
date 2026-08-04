import { Geolocation } from '@capacitor/geolocation';
import { PushNotifications } from '@capacitor/push-notifications';
import { Capacitor } from '@capacitor/core';

/**
 * Request dynamic runtime permissions required by the application
 * (Geolocation and Push Notifications) at once, ensuring a smooth UX.
 */
export async function requestAllAppPermissions() {
  console.log("Starting runtime permission requests...");
  
  if (Capacitor.getPlatform() === 'web') {
    console.log("Web platform detected. Skipping native capability permission requests.");
    
    // Web notifications fallback
    if ("Notification" in window && Notification.permission !== "granted" && Notification.permission !== "denied") {
      try {
        await Notification.requestPermission();
      } catch (e) {
        console.warn("Web Notification permission request failed:", e);
      }
    }
    return;
  }

  try {
    // 1. LOCATION
    const locationStatus = await Geolocation.checkPermissions();
    if (locationStatus.location !== 'granted') {
      await Geolocation.requestPermissions();
    }

    // 2. NOTIFICATIONS
    const notificationStatus = await PushNotifications.checkPermissions();
    if (notificationStatus.receive !== 'granted') {
      await PushNotifications.requestPermissions();
    }
    
    console.log("All permissions handled.");
  } catch (error) {
    console.error("Error requesting permissions:", error);
  }
}

