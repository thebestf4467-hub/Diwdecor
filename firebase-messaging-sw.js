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

messaging.onBackgroundMessage((payload) => {
  // Notification payloads are displayed by the browser automatically.
  // This handler intentionally avoids showing a duplicate notification.
  console.log("[MD Decor] Background message received:", payload);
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
