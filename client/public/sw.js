// Herssentials service worker: makes the site installable and keeps the look
// working when the connection drops. It never touches the server API or payments.
const CACHE = "herssentials-v1";
const SHELL = [
  "/",
  "/logo-brown.png",
  "/logo-cream.png",
  "/logo-mark-brown.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(SHELL))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // API, Paystack, Cloudinary: leave alone

  // Pages: always try the live site first, fall back to the saved home page offline
  if (req.mode === "navigate") {
    event.respondWith(fetch(req).catch(() => caches.match("/")));
    return;
  }

  // Videos are streamed in pieces, so do not store them
  if (url.pathname.startsWith("/videos/")) return;

  // Built files and images: use the saved copy if we have one
  event.respondWith(
    caches.match(req).then(
      (hit) =>
        hit ||
        fetch(req).then((res) => {
          if (
            res.ok &&
            (url.pathname.startsWith("/assets/") ||
              /\.(png|jpg|svg|woff2)$/.test(url.pathname))
          ) {
            const copy = res.clone();
            caches.open(CACHE).then((cache) => cache.put(req, copy));
          }
          return res;
        }),
    ),
  );
});

// ---- Order alerts (sent by the server when a customer pays) ----
self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    /* plain text alert */
  }
  event.waitUntil(
    self.registration.showNotification(data.title || "Herssentials", {
      body: data.body || "",
      icon: "/icon-192.png",
      badge: "/logo-mark-brown.png",
      data: { url: data.url || "/" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || "/";
  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((list) => {
        for (const client of list) {
          if ("focus" in client) {
            client.navigate(url);
            return client.focus();
          }
        }
        return self.clients.openWindow(url);
      }),
  );
});
