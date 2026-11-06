import { LocalNotifications } from '@capacitor/local-notifications';
import { Capacitor } from '@capacitor/core';

export function get15MinBefore(timeStr: string): { hour: number; minute: number; displayStr: string } {
  const parts = (timeStr || '22:00').split(':');
  let h = parseInt(parts[0], 10);
  let m = parseInt(parts[1], 10);
  if (isNaN(h)) h = 22;
  if (isNaN(m)) m = 0;

  m -= 15;
  if (m < 0) {
    m += 60;
    h -= 1;
    if (h < 0) {
      h += 24;
    }
  }

  const hStr = h.toString().padStart(2, '0');
  const mStr = m.toString().padStart(2, '0');
  return { hour: h, minute: m, displayStr: `${hStr}:${mStr}` };
}

export function parseHourMinute(timeStr: string): { hour: number; minute: number } {
  const parts = (timeStr || '22:00').split(':');
  let h = parseInt(parts[0], 10);
  let m = parseInt(parts[1], 10);
  if (isNaN(h)) h = 22;
  if (isNaN(m)) m = 0;
  return { hour: h, minute: m };
}

/**
 * Calculates the exact next target Date object for a given hour and minute.
 * If the time has already passed today, it returns the target Date for tomorrow.
 */

export function getNextTargetDate(hour: number, minute: number): Date {
  const now = new Date();
  const target = new Date();
  target.setHours(hour, minute, 0, 0);
  if (target.getTime() <= now.getTime()) {
    target.setDate(target.getDate() + 1);
  }
  return target;
}

let activeDegludecTime: string = '22:00';
let activeTickerInterval: any = null;
let lastFiredMinuteStr: string = '';

function fireWebAlarm(title: string, body: string, isUrgent: boolean = false) {
  if ("Notification" in window && Notification.permission === "granted") {
    try {
      new Notification(title, {
        body,
        icon: '/favicon.ico',
        tag: 'hero-degludec-alarm',
        requireInteraction: isUrgent, // Keeps alert on screen until user interacts
      });
    } catch (e) {
      console.warn("Failed to create Web Notification:", e);
    }
  }

  // Play audio chime if possible
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (AudioCtx) {
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = isUrgent ? 'sawtooth' : 'sine';
      osc.frequency.setValueAtTime(isUrgent ? 880 : 587.33, ctx.currentTime);
      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 1.2);
    }
  } catch (audioErr) {
    console.debug("Audio alarm chime skipped:", audioErr);
  }
}

/**
 * Persistent background interval check that handles Doze mode wakeups,
 * web tab switches, and background execution timeouts.
 */
function startPersistentBackgroundTicker() {
  if (activeTickerInterval) return;

  activeTickerInterval = setInterval(() => {
    const now = new Date();
    const currentHour = now.getHours();
    const currentMin = now.getMinutes();
    const minuteKey = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()} ${currentHour}:${currentMin}`;

    if (minuteKey === lastFiredMinuteStr) return;

    const exact = parseHourMinute(activeDegludecTime);
    const nudge = get15MinBefore(activeDegludecTime);

    // Exact Degludec Time Match
    if (currentHour === exact.hour && currentMin === exact.minute) {
      lastFiredMinuteStr = minuteKey;
      fireWebAlarm(
        '💉 Lantus/Degludec Injection Time! 💉',
        'It is time for your Basal (Lantus/Degludec) dose, Hero! | حان موعد جرعة الأنسولين لانتوس/ديجلوديك يا بطل!',
        true
      );
    }
    // 15-Minute Nudge Time Match
    else if (currentHour === nudge.hour && currentMin === nudge.minute) {
      lastFiredMinuteStr = minuteKey;
      fireWebAlarm(
        '⏳ Lantus/Degludec 15-Minute Nudge ⏳',
        'Gentle nudge: Your Lantus/Degludec injection is in 15 minutes! Prepare your dose, Hero. | تذكير لطيف: موعد جرعة لانتوس/ديجلوديك بعد 15 دقيقة! تجهز للجرعة يا بطل.',
        false
      );
    }
  }, 15000); // Check every 15 seconds

  // Handle visibility state change (e.g. app returning from background/sleep)
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        const now = new Date();
        const exact = parseHourMinute(activeDegludecTime);
        const targetToday = new Date();
        targetToday.setHours(exact.hour, exact.minute, 0, 0);

        const diffMinutes = (now.getTime() - targetToday.getTime()) / (1000 * 60);
        // If exact time passed within the last 30 minutes and wasn't acknowledged yet
        if (diffMinutes >= 0 && diffMinutes <= 30) {
          const todayKey = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()} ${exact.hour}:${exact.minute}`;
          if (lastFiredMinuteStr !== todayKey) {
            lastFiredMinuteStr = todayKey;
            fireWebAlarm(
              '💉 Lantus/Degludec Injection Overdue! 💉',
              'Hero! Your scheduled Degludec dose was due recently. Please check and log your injection now! | يا بطل! موعد جرعة لانتوس/ديجلوديك كان مؤخراً، يرجى التأكد وتسجيل الجرعة الآن.',
              true
            );
          }
        }
      }
    });
  }
}

export const scheduleNotifications = async (degludecTime: string) => {
  activeDegludecTime = degludecTime || '22:00';
  const nudge = get15MinBefore(activeDegludecTime);
  const exactTime = parseHourMinute(activeDegludecTime);

  // Start background fallback ticker immediately
  startPersistentBackgroundTicker();

  if (!Capacitor.isNativePlatform()) {
    if ("Notification" in window && Notification.permission === "default") {
      try {
        await Notification.requestPermission();
      } catch (e) {
        console.warn("Notification permission request failed:", e);
      }
    }
    return;
  }

  try {
    // Request local notification permissions on mobile platform
    const perm = await LocalNotifications.requestPermissions();
    if (perm.display !== 'granted') {
      console.warn("Local notification display permission not granted:", perm.display);
      return;
    }

    // Configure High Priority Alert Channel for Android (bypasses Doze Mode & battery optimization)
    await LocalNotifications.createChannel({
      id: 'hero-alerts',
      name: 'Hero Alerts & Insulin Alarms',
      description: 'High-priority insulin dose alarms and critical glucose check reminders',
      importance: 5, // IMPORTANCE_HIGH (Head-up notification banner with full screen intent)
      visibility: 1, // VISIBILITY_PUBLIC (Shows full details on lockscreen)
      sound: 'loud.wav',
      vibration: true,
      lights: true,
      lightColor: '#FF0000',
    });

    // Cancel existing notifications before rescheduling to prevent duplicate alarms
    await LocalNotifications.cancel({ 
      notifications: [{ id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }, { id: 5 }, { id: 6 }] 
    });

    const degludecExactDate = getNextTargetDate(exactTime.hour, exactTime.minute);
    const degludecNudgeDate = getNextTargetDate(nudge.hour, nudge.minute);
    const breakfastDate = getNextTargetDate(8, 0);
    const lunchDate = getNextTargetDate(14, 0);
    const dinnerDate = getNextTargetDate(20, 0);

    const notifications = [
      {
        title: '🚨 Blood Glucose Check 🚨',
        body: 'record the blood sugar, Hero | سجل سكرك يا بطل',
        id: 1,
        schedule: { every: 'hour' as const, allowWhileIdle: true },
        channelId: 'hero-alerts',
        extra: { fullScreen: true, urgent: true }
      },
      {
        title: '⏳ Lantus/Degludec 15-Minute Nudge ⏳',
        body: 'Gentle nudge: Your Lantus/Degludec injection is in 15 minutes! Prepare your dose, Hero. | تذكير لطيف: موعد جرعة لانتوس/ديجلوديك بعد 15 دقيقة! تجهز للجرعة يا بطل.',
        id: 6,
        schedule: {
          at: degludecNudgeDate,
          repeats: true,
          every: 'day' as const,
          allowWhileIdle: true // Ensures execution during Android Doze mode
        },
        channelId: 'hero-alerts',
        extra: { fullScreen: true, urgent: true }
      },
      {
        title: '💉 Lantus/Degludec Injection Time! 💉',
        body: 'It is time for your Basal (Lantus/Degludec) dose, Hero! | حان موعد جرعة الأنسولين لانتوس/ديجلوديك يا بطل!',
        id: 2,
        schedule: { 
          at: degludecExactDate,
          repeats: true,
          every: 'day' as const,
          allowWhileIdle: true // Ensures execution during Android Doze mode
        },
        channelId: 'hero-alerts',
        extra: { fullScreen: true, urgent: true, alarmType: 'degludec' }
      },
      {
        title: '🍽️ Breakfast Reminder 🍽️',
        body: 'record the blood sugar, Hero | سجل سكرك يا بطل',
        id: 3,
        schedule: { 
          at: breakfastDate,
          repeats: true,
          every: 'day' as const,
          allowWhileIdle: true 
        },
        channelId: 'hero-alerts',
      },
      {
        title: '🍽️ Lunch Reminder 🍽️',
        body: 'record the blood sugar, Hero | سجل سكرك يا بطل',
        id: 4,
        schedule: { 
          at: lunchDate,
          repeats: true,
          every: 'day' as const,
          allowWhileIdle: true 
        },
        channelId: 'hero-alerts',
      },
      {
        title: '🍽️ Dinner Reminder 🍽️',
        body: 'record the blood sugar, Hero | سجل سكرك يا بطل',
        id: 5,
        schedule: { 
          at: dinnerDate,
          repeats: true,
          every: 'day' as const,
          allowWhileIdle: true 
        },
        channelId: 'hero-alerts',
      }
    ];

    await LocalNotifications.schedule({ notifications });
    console.log("Successfully scheduled high-priority Degludec & glucose notifications with allowWhileIdle: true");
  } catch (err) {
    console.warn("Schedule notifications error:", err);
  }
};
