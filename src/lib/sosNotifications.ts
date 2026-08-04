import { LocalNotifications } from '@capacitor/local-notifications';
import { PushNotifications } from '@capacitor/push-notifications';
import { Capacitor } from '@capacitor/core';

export const SOS_CHANNEL_ID = 'sos-emergency-alerts';

export async function setupSosNotificationChannel() {
  if (Capacitor.getPlatform() === 'web') return;

  try {
    // 1. Set up high-priority channel for Local Notifications (used for simulating/showing the alarm)
    await LocalNotifications.createChannel({
      id: SOS_CHANNEL_ID,
      name: 'Emergency SOS Alerts',
      description: 'High priority alerts for SOS emergencies',
      importance: 5, // MAX importance to bypass DND (requires user granting DND override or specific OS handling)
      vibration: true,
      visibility: 1, // PUBLIC
      sound: 'alarm.wav', // Requires adding alarm.wav to android/app/src/main/res/raw/
    });

    // 2. Set up high-priority channel for Push Notifications (FCM)
    await PushNotifications.createChannel({
      id: SOS_CHANNEL_ID,
      name: 'Emergency SOS Alerts',
      description: 'High priority alerts for SOS emergencies',
      importance: 5,
      vibration: true,
      visibility: 1,
      sound: 'alarm.wav',
    });
    
    console.log("SOS Notification Channels created with High Importance.");
  } catch (error) {
    console.error("Failed to set up SOS notification channels:", error);
  }
}

/**
 * Triggers a local SOS notification to simulate the receiver experience.
 * On real implementations, the receiver gets an FCM payload that triggers this.
 */
export async function triggerReceiverSosNotification(title: string, body: string) {
  if (Capacitor.getPlatform() === 'web') {
    if ("Notification" in window && Notification.permission === "granted") {
      navigator.serviceWorker.ready.then((registration) => {
        registration.showNotification(title, {
          body: body,
          icon: '/icon.png',
          vibrate: [500, 200, 500, 200, 500, 200, 500],
          requireInteraction: true,
        } as any);
      });
    }
    return;
  }

  try {
    await LocalNotifications.schedule({
      notifications: [
        {
          title: title,
          body: body,
          id: new Date().getTime(),
          channelId: SOS_CHANNEL_ID,
          smallIcon: 'ic_stat_sos', // Ensure this exists in android drawable
          autoCancel: false,
          ongoing: true, // Cannot swipe away easily
        }
      ]
    });
  } catch (error) {
    console.error("Failed to trigger SOS notification:", error);
  }
}
