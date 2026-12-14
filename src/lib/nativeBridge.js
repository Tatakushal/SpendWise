import { Capacitor } from '@capacitor/core';

export function isNativeApp() {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

export function getPlatform() {
  try {
    return Capacitor.getPlatform(); // 'android' | 'ios' | 'web'
  } catch {
    return 'web';
  }
}

/**
 * Tactile haptic feedback on native Android/iOS (graceful no-op on desktop web)
 */
export async function triggerHaptic(type = 'light') {
  if (!isNativeApp()) {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(type === 'heavy' ? 25 : 10);
      } catch {}
    }
    return;
  }
  try {
    const { Haptics, ImpactStyle, NotificationType } = await import('@capacitor/haptics');
    if (type === 'success') {
      await Haptics.notification({ type: NotificationType.Success });
    } else if (type === 'warning') {
      await Haptics.notification({ type: NotificationType.Warning });
    } else if (type === 'heavy') {
      await Haptics.impact({ style: ImpactStyle.Heavy });
    } else if (type === 'medium') {
      await Haptics.impact({ style: ImpactStyle.Medium });
    } else {
      await Haptics.impact({ style: ImpactStyle.Light });
    }
  } catch {}
}

/**
 * Sync Android / iOS Status Bar colors with Light Fintech Pop vs. Midnight Ink Dark Mode
 */
export async function syncStatusBar(darkInk) {
  if (!isNativeApp()) return;
  try {
    const { StatusBar, Style } = await import('@capacitor/status-bar');
    await StatusBar.setStyle({ style: darkInk ? Style.Dark : Style.Light });
    if (getPlatform() === 'android') {
      await StatusBar.setBackgroundColor({ color: darkInk ? '#0B0E14' : '#FFFDF5' });
    }
  } catch {}
}

/**
 * Hide native splash screen once React has mounted
 */
export async function hideSplashScreen() {
  if (!isNativeApp()) return;
  try {
    const { SplashScreen } = await import('@capacitor/splash-screen');
    await SplashScreen.hide();
  } catch {}
}

/**
 * Register Android hardware back button & app resume listeners
 * Returns an async cleanup function.
 */
export async function registerNativeLifecycle({ onBack, onResume }) {
  if (!isNativeApp()) return () => {};
  const handles = [];
  try {
    const { App } = await import('@capacitor/app');
    if (onBack) {
      const h = await App.addListener('backButton', ({ canGoBack }) => {
        const handled = onBack(canGoBack);
        if (!handled && !canGoBack) {
          App.minimizeApp?.();
        }
      });
      handles.push(h);
    }
    if (onResume) {
      const h = await App.addListener('appStateChange', ({ isActive }) => {
        if (isActive) onResume();
      });
      handles.push(h);
    }
  } catch {}
  return () => {
    handles.forEach((h) => {
      try {
        h.remove();
      } catch {}
    });
  };
}

/**
 * Schedule native bill-due reminder notification on Android/iOS
 */
export async function scheduleBillReminder({ id, title, body, atDate }) {
  if (!isNativeApp()) return false;
  try {
    const { LocalNotifications } = await import('@capacitor/local-notifications');
    const perm = await LocalNotifications.requestPermissions();
    if (perm.display !== 'granted') return false;
    await LocalNotifications.schedule({
      notifications: [
        {
          id: Math.abs(Number(id) || Math.floor(Math.random() * 100000)),
          title,
          body,
          schedule: { at: atDate instanceof Date ? atDate : new Date(Date.now() + 5000) },
          smallIcon: 'ic_stat_icon_config_sample',
          iconColor: '#FFD84D',
        },
      ],
    });
    return true;
  } catch {
    return false;
  }
}

const DAILY_REMINDER_KEY = 'spendwise_daily_reminder_v1';
const DAILY_REMINDER_ID = 90210;

export function readReminderConfig() {
  try {
    const raw = localStorage.getItem(DAILY_REMINDER_KEY);
    if (!raw) return { enabled: false, hour: 21, minute: 0 };
    const parsed = JSON.parse(raw);
    return {
      enabled: Boolean(parsed?.enabled),
      hour: Number.isFinite(Number(parsed?.hour)) ? Number(parsed.hour) : 21,
      minute: Number.isFinite(Number(parsed?.minute)) ? Number(parsed.minute) : 0,
    };
  } catch {
    return { enabled: false, hour: 21, minute: 0 };
  }
}

export async function configureDailyExpenseReminder({ enabled, hour = 21, minute = 0 }) {
  const next = { enabled: Boolean(enabled), hour: Number(hour) || 21, minute: Number(minute) || 0 };
  try {
    localStorage.setItem(DAILY_REMINDER_KEY, JSON.stringify(next));
  } catch {}

  if (isNativeApp()) {
    try {
      const { LocalNotifications } = await import('@capacitor/local-notifications');
      await LocalNotifications.cancel({ notifications: [{ id: DAILY_REMINDER_ID }] }).catch(() => {});
      if (!next.enabled) return { ok: true, message: 'Daily reminder turned off.' };
      const perm = await LocalNotifications.requestPermissions();
      if (perm.display !== 'granted') {
        return { ok: false, message: 'Notification permission denied on device.' };
      }
      await LocalNotifications.schedule({
        notifications: [
          {
            id: DAILY_REMINDER_ID,
            title: 'SpendWise Daily Check-In',
            body: 'Spent anything today? Log it in 5 seconds to keep your Habit Score sharp!',
            schedule: { on: { hour: next.hour, minute: next.minute }, repeats: true, allowWhileIdle: true },
            smallIcon: 'ic_stat_icon_config_sample',
            iconColor: '#FFD84D',
          },
        ],
      });
      return { ok: true, message: `Daily Android reminder set for ${next.hour > 12 ? `${next.hour - 12}:00 PM` : `${next.hour}:00 AM`}.` };
    } catch {
      return { ok: false, message: 'Could not schedule native reminder.' };
    }
  }

  // Web PWA Notification permission
  if (!next.enabled) return { ok: true, message: 'Daily reminder turned off.' };
  if (typeof window !== 'undefined' && 'Notification' in window) {
    try {
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') {
        return { ok: false, message: 'Browser notification permission was blocked.' };
      }
      new Notification('SpendWise Reminder Enabled', {
        body: `We'll remind you daily around ${next.hour > 12 ? `${next.hour - 12}:00 PM` : `${next.hour}:00 AM`} to log expenses.`,
        icon: './icon-512.png',
      });
      return { ok: true, message: 'Browser reminder enabled!' };
    } catch {}
  }
  return { ok: true, message: 'Reminder preference saved.' };
}
