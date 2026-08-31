/**
 * Device & Background Notifications Utility
 * Integrates Web Notifications API, Service Worker, and Local Storage
 * to dispatch native system alerts directly to mobile phones, tablets, and desktop devices.
 */

const STORAGE_KEY_ENABLED = "dairy_device_notifications_enabled";
const STORAGE_KEY_NOTIFIED_IDS = "dairy_notified_device_ids";

let swRegistration: ServiceWorkerRegistration | null = null;

// Initialize and register service worker
export async function initDeviceNotifications(): Promise<void> {
  if (typeof window === "undefined") return;

  if ("serviceWorker" in navigator) {
    try {
      const reg = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
      swRegistration = reg;
      console.log("Dairy Farm Service Worker registered successfully for device notifications:", reg.scope);
    } catch (err) {
      console.warn("Service Worker registration notice (falling back to standard Notification API):", err);
    }
  }
}

// Check browser support
export function isNotificationSupported(): boolean {
  return typeof window !== "undefined" && "Notification" in window;
}

// Check if running inside an iframe
export function isRunningInIframe(): boolean {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

// Detailed diagnostic for notification status
export function getNotificationDiagnostics(): {
  supported: boolean;
  permission: NotificationPermission | "unsupported";
  inIframe: boolean;
  enabled: boolean;
  reason?: string;
  solution?: string;
} {
  const supported = isNotificationSupported();
  if (!supported) {
    return {
      supported: false,
      permission: "unsupported",
      inIframe: isRunningInIframe(),
      enabled: false,
      reason: "Your browser does not support the Web Notifications API.",
      solution: "Use a modern browser like Chrome, Edge, Safari (iOS 16.4+), or Firefox.",
    };
  }

  const permission = Notification.permission;
  const inIframe = isRunningInIframe();
  const enabled = isDeviceNotificationEnabled();

  if (inIframe && permission !== "granted") {
    return {
      supported: true,
      permission,
      inIframe: true,
      enabled,
      reason: "Browsers restrict notification permission inside preview iframes for security.",
      solution: "Open this application in a new browser tab or full window to allow device notifications.",
    };
  }

  if (permission === "denied") {
    return {
      supported: true,
      permission: "denied",
      inIframe,
      enabled: false,
      reason: "Notifications were blocked in your browser site permissions.",
      solution: "Click the lock/settings icon (🔒 or ⚙️) next to the URL in your browser address bar and change Notifications to 'Allow'.",
    };
  }

  return {
    supported: true,
    permission,
    inIframe,
    enabled,
  };
}


// Get current permission status
export function getDeviceNotificationPermission(): NotificationPermission | "unsupported" {
  if (!isNotificationSupported()) return "unsupported";
  return Notification.permission;
}

// Check if user has enabled notifications in the app
export function isDeviceNotificationEnabled(): boolean {
  if (!isNotificationSupported()) return false;
  if (Notification.permission !== "granted") return false;
  return localStorage.getItem(STORAGE_KEY_ENABLED) === "true";
}

// Toggle or set device notifications preference
export function setDeviceNotificationPreference(enabled: boolean): void {
  localStorage.setItem(STORAGE_KEY_ENABLED, enabled ? "true" : "false");
}

// Request permission from the user's browser/OS
export async function requestDeviceNotificationPermission(): Promise<{
  status: NotificationPermission | "unsupported";
  enabled: boolean;
}> {
  if (!isNotificationSupported()) {
    return { status: "unsupported", enabled: false };
  }

  try {
    // Ensure service worker is registered
    await initDeviceNotifications();

    const permission = await Notification.requestPermission();
    if (permission === "granted") {
      setDeviceNotificationPreference(true);
      
      // Dispatch immediate confirmation alert
      await sendDeviceNotification("🔔 Farm Alerts Connected", {
        body: "Device notifications active! You will receive live alerts for PD checks, vaccinations, milk withdrawals, and calvings.",
        tag: "welcome-alert",
        icon: "/bella-cow.jpg",
      });

      return { status: "granted", enabled: true };
    } else {
      setDeviceNotificationPreference(false);
      return { status: permission, enabled: false };
    }
  } catch (err) {
    console.error("Error requesting notification permission:", err);
    return { status: "denied", enabled: false };
  }
}

// Send a native OS / Device notification
export async function sendDeviceNotification(
  title: string,
  options: {
    body: string;
    tag?: string;
    icon?: string;
    badge?: string;
    data?: any;
    silent?: boolean;
    requireInteraction?: boolean;
  }
): Promise<boolean> {
  if (!isNotificationSupported() || Notification.permission !== "granted") {
    return false;
  }

  const notificationOptions: NotificationOptions = {
    body: options.body,
    icon: options.icon || "/bella-cow.jpg",
    badge: options.badge || "/bella-cow.jpg",
    tag: options.tag || `dairy-alert-${Date.now()}`,
    data: options.data || { url: window.location.href },
    silent: options.silent || false,
    requireInteraction: options.requireInteraction ?? false,
  };

  // 1. Try sending via Service Worker Registration (works even if minimized)
  try {
    if (!swRegistration && "serviceWorker" in navigator) {
      swRegistration = await navigator.serviceWorker.ready.catch(() => null);
    }

    if (swRegistration && "showNotification" in swRegistration) {
      await swRegistration.showNotification(title, notificationOptions);
      return true;
    }
  } catch (swErr) {
    console.warn("ServiceWorker showNotification failed, falling back to Notification constructor:", swErr);
  }

  // 2. Fallback to standard Notification API
  try {
    const notif = new Notification(title, notificationOptions);
    notif.onclick = () => {
      window.focus();
      notif.close();
    };
    return true;
  } catch (err) {
    console.warn("Notification constructor error:", err);
    return false;
  }
}

// Send a test notification to verify device connection
export async function sendTestDeviceNotification(): Promise<boolean> {
  return await sendDeviceNotification("🚜 Farm Notification Test", {
    body: "Test successful! Your device is synced with the Commercial Dairy Farm Management system.",
    tag: "test-device-notification-" + Date.now(),
    icon: "/bella-cow.jpg",
  });
}

// Track sent notification IDs to prevent spamming
function getNotifiedIds(): Set<string> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_NOTIFIED_IDS);
    if (raw) return new Set(JSON.parse(raw));
  } catch {}
  return new Set();
}

function saveNotifiedId(id: string): void {
  try {
    const set = getNotifiedIds();
    set.add(id);
    // Keep max 200 IDs
    const arr = Array.from(set).slice(-200);
    localStorage.setItem(STORAGE_KEY_NOTIFIED_IDS, JSON.stringify(arr));
  } catch {}
}

// Dispatch device notifications for any unread/new reminders
export async function syncAndNotifyDeviceAlerts(
  notifications: Array<{ id: string; title: string; message: string; read: boolean }>
): Promise<void> {
  if (!isDeviceNotificationEnabled()) return;

  const notified = getNotifiedIds();
  const unreadAlerts = notifications.filter(n => !n.read && !notified.has(n.id));

  for (const alert of unreadAlerts) {
    await sendDeviceNotification(`⚠️ ${alert.title}`, {
      body: alert.message,
      tag: `farm-alert-${alert.id}`,
      icon: "/bella-cow.jpg",
      requireInteraction: false,
    });
    saveNotifiedId(alert.id);
  }
}
