import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';

/**
 * Trigger light haptic impact feedback (e.g. for subtle button clicks, selection)
 */
export const triggerImpactLight = async () => {
  try {
    await Haptics.impact({ style: ImpactStyle.Light });
  } catch {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try { navigator.vibrate(10); } catch {}
    }
  }
};

/**
 * Trigger medium haptic impact feedback (e.g. for adding items to meal, primary buttons)
 */
export const triggerImpactMedium = async () => {
  try {
    await Haptics.impact({ style: ImpactStyle.Medium });
  } catch {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try { navigator.vibrate(25); } catch {}
    }
  }
};

/**
 * Trigger heavy haptic impact feedback (e.g. for major actions, calculations)
 */
export const triggerImpactHeavy = async () => {
  try {
    await Haptics.impact({ style: ImpactStyle.Heavy });
  } catch {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try { navigator.vibrate(40); } catch {}
    }
  }
};

/**
 * Trigger notification success haptic feedback (e.g. meal saved, item added)
 */
export const triggerNotificationSuccess = async () => {
  try {
    await Haptics.notification({ type: NotificationType.Success });
  } catch {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try { navigator.vibrate([15, 30, 15]); } catch {}
    }
  }
};

/**
 * Trigger selection changed haptic feedback (e.g. switching tabs, toggling trend selection)
 */
export const triggerSelectionChanged = async () => {
  try {
    await Haptics.selectionChanged();
  } catch {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try { navigator.vibrate(8); } catch {}
    }
  }
};
