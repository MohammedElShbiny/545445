import { LocalNotifications } from '@capacitor/local-notifications';
import { Capacitor } from '@capacitor/core';

export const scheduleNotifications = async (degludecTime: string) => {
  if (!Capacitor.isNativePlatform()) {
    console.log("LocalNotifications skipped on web platform.");
    return;
  }

  try {
    // Request permissions
    const perm = await LocalNotifications.requestPermissions();
    if (perm.display !== 'granted') return;

    // Create channel for Android
    await LocalNotifications.createChannel({
      id: 'hero-alerts',
      name: 'Hero Alerts',
      description: 'Important reminders for Hero Sugar',
      importance: 5,
      visibility: 1,
      sound: 'loud.wav',
    });

    // Cancel existing notifications to avoid duplicates
    await LocalNotifications.cancel({ notifications: [{ id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }, { id: 5 }] });

    const notifications = [
      {
        title: '🚨 Blood Glucose Check 🚨',
        body: 'record the blood sugar, Hero | سجل سكرك يا بطل',
        id: 1,
        schedule: { every: 'hour' as const },
        channelId: 'hero-alerts',
      },
      {
        title: '💉 Insulin Reminder 💉',
        body: 'Record your Basal (Lantus/Degludec) dose, Hero! | سجل جرعة الأنسولين لانتوس/ديجلوديك يا بطل',
        id: 2,
        schedule: { 
            on: { 
                hour: isNaN(parseInt(degludecTime.split(':')[0])) ? 22 : parseInt(degludecTime.split(':')[0]), 
                minute: isNaN(parseInt(degludecTime.split(':')[1])) ? 0 : parseInt(degludecTime.split(':')[1]) 
            },
            repeats: true
        },
        channelId: 'hero-alerts',
      },
      {
        title: '🍽️ Breakfast Reminder 🍽️',
        body: 'record the blood sugar, Hero | سجل سكرك يا بطل',
        id: 3,
        schedule: { on: { hour: 8, minute: 0 }, repeats: true },
        channelId: 'hero-alerts',
      },
      {
        title: '🍽️ Lunch Reminder 🍽️',
        body: 'record the blood sugar, Hero | سجل سكرك يا بطل',
        id: 4,
        schedule: { on: { hour: 14, minute: 0 }, repeats: true },
        channelId: 'hero-alerts',
      },
      {
        title: '🍽️ Dinner Reminder 🍽️',
        body: 'record the blood sugar, Hero | سجل سكرك يا بطل',
        id: 5,
        schedule: { on: { hour: 20, minute: 0 }, repeats: true },
        channelId: 'hero-alerts',
      }
    ];

    await LocalNotifications.schedule({ notifications });
  } catch (err) {
    console.warn("Schedule notifications error:", err);
  }
};
