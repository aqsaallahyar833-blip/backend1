// Dairy Farm Management - Service Worker for Background & Device Push Notifications
const CACHE_NAME = "dairy-farm-cache-v1";

self.addEventListener("install", (event) => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

// Handle Background Push Events
self.addEventListener("push", (event) => {
  let data = {
    title: "Dairy Farm Alert",
    body: "You have a new farm management notification.",
    icon: "/icon-192.png",
    badge: "/icon-192.png",
    data: { url: "/" },
  };

  if (event.data) {
    try {
      data = { ...data, ...event.data.json() };
    } catch {
      data.body = event.data.text();
    }
  }

  const options = {
    body: data.body,
    icon: data.icon || "/bella-cow.jpg",
    badge: data.badge || "/bella-cow.jpg",
    vibrate: [200, 100, 200, 100, 200],
    data: data.data || { url: "/" },
    tag: data.tag || "farm-alert-" + Date.now(),
    renotify: true,
    requireInteraction: true,
    actions: [
      { action: "open", title: "View Alert" },
      { action: "dismiss", title: "Dismiss" }
    ]
  };

  event.waitUntil(
    self.registration.showNotification(data.title, options)
  );
});

// Handle Notification Click
self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  if (event.action === "dismiss") {
    return;
  }

  const targetUrl = event.notification.data?.url || "/";

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      // If a window is already open, focus it
      for (const client of clientList) {
        if (client.url && "focus" in client) {
          if (client.url.includes(self.location.origin)) {
            return client.focus();
          }
        }
      }
      // Otherwise open a new window
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});

// Handle client messages (e.g., dispatching notification from foreground/background interval)
self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SHOW_NOTIFICATION") {
    const { title, options } = event.data;
    self.registration.showNotification(title, {
      icon: "/bella-cow.jpg",
      badge: "/bella-cow.jpg",
      vibrate: [200, 100, 200],
      requireInteraction: false,
      ...options,
    });
  }
});
