importScripts("https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js");

firebase.initializeApp({
  apiKey: "AIzaSyB_Rj089s8Pwh5hrZjzAcki-gN7VL8JhB0",
  authDomain: "diwd-a7709.firebaseapp.com",
  databaseURL: "https://diwd-a7709-default-rtdb.firebaseio.com",
  projectId: "diwd-a7709",
  storageBucket: "diwd-a7709.firebasestorage.app",
  messagingSenderId: "190314181686",
  appId: "1:190314181686:web:97b7f8674522bdbb4d5497",
  measurementId: "G-VSGFFD435W"
});

const messaging = firebase.messaging();

const MD_NOTIFICATION_DB = "md_notifications_v1";

function saveMDNotificationInWorker(payload) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(MD_NOTIFICATION_DB, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains("items")) request.result.createObjectStore("items", { keyPath: "id" });
    };
    request.onsuccess = () => {
      const db = request.result;
      const data = payload && payload.data || {};
      const notice = payload && payload.notification || {};
      const item = {
        id: String(payload && payload.messageId || data.messageId || data.id || ("md-" + Date.now() + "-" + Math.random().toString(36).slice(2, 8))),
        title: String(notice.title || data.title || data.notificationTitle || "MD Studio").slice(0, 120),
        body: String(notice.body || data.body || data.notificationBody || "").slice(0, 600),
        receivedAt: Date.now(),
        read: false
      };
      const tx = db.transaction("items", "readwrite");
      tx.objectStore("items").put(item);
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onerror = () => { db.close(); reject(tx.error); };
    };
    request.onerror = () => reject(request.error);
  });
}

messaging.onBackgroundMessage((payload) => {
  // Explicitly display the system notification. This is required for data-only FCM
  // messages and ensures the notification is visible after the page is closed.
  console.log("[MD Decor] Background message received:", payload);
  const data = payload && payload.data || {};
  const notice = payload && payload.notification || {};
  const title = String(notice.title || data.title || data.notificationTitle || "MD Studio");
  const body = String(notice.body || data.body || data.notificationBody || "لديك تحديث جديد من MD Decor");
  const targetUrl = data.url || data.link || "/";
  const notificationOptions = {
    body,
    icon: "/app-icon.png",
    badge: "/app-icon.png",
    tag: String(data.tag || data.messageId || "md-decor-update"),
    renotify: true,
    data: { url: targetUrl },
    vibrate: [200, 100, 200]
  };

  return Promise.all([
    self.registration.showNotification(title, notificationOptions),
    saveMDNotificationInWorker(payload).catch(error => {
      console.warn("[MD Decor] Notification archive failed:", error);
    })
  ]);
});

self.addEventListener("notificationclick", event => {
  event.notification.close();
  const target = new URL(
    event.notification.data && event.notification.data.url || "/",
    self.location.origin
  ).href;

  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const client of windows) {
      if (client.url.startsWith(self.location.origin) && "focus" in client) {
        await client.navigate(target);
        return client.focus();
      }
    }
    return self.clients.openWindow(target);
  })());
});


// MD site update support: activate new versions immediately and refresh app files
// from the network instead of keeping stale HTML, JavaScript, or CSS.
self.addEventListener("install", event => {
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("message", event => {
  if (event.data && event.data.type === "MD_SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (
    request.mode === "navigate" ||
    /\\.(?:html?|js|css|json)$/i.test(url.pathname)
  ) {
    event.respondWith(fetch(request, { cache: "no-store" }));
  }
});
