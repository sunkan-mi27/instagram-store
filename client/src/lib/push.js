import { API, authFetch } from "./api";

export const toBytes = (b64) => {
  const pad = "=".repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
};

export const pushSupported = () =>
  "serviceWorker" in navigator &&
  "PushManager" in window &&
  "Notification" in window;

export async function currentSubscription() {
  if (!pushSupported()) return null;
  const reg = await navigator.serviceWorker.getRegistration();
  return reg ? reg.pushManager.getSubscription() : null;
}

export async function enableAlerts() {
  if (!import.meta.env.PROD)
    throw new Error(
      "Order alerts only work on the live website, not on localhost.",
    );
  if (!pushSupported()) {
    throw new Error(
      "This browser cannot show alerts. On iPhone, install the app to the home screen first.",
    );
  }
  const permission = await Notification.requestPermission();
  if (permission !== "granted") {
    throw new Error(
      "Alerts are blocked. Allow notifications for this site in your phone settings, then try again.",
    );
  }
  const reg = await navigator.serviceWorker.ready;
  const { key } = await (await fetch(`${API}/api/push/key`)).json();
  if (!key) throw new Error("Alerts are not set up on the server yet.");

  const sub =
    (await reg.pushManager.getSubscription()) ||
    (await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: toBytes(key),
    }));
  const { endpoint, keys } = sub.toJSON();
  const res = await authFetch("/api/push/subscribe", {
    method: "POST",
    body: JSON.stringify({ endpoint, keys }),
  });
  if (!res.ok) throw new Error("Could not save alerts. Please try again.");
}

export async function disableAlerts() {
  const sub = await currentSubscription();
  if (!sub) return;
  await authFetch("/api/push/unsubscribe", {
    method: "POST",
    body: JSON.stringify({ endpoint: sub.endpoint }),
  });
  await sub.unsubscribe();
}

export async function sendTest() {
  const res = await authFetch("/api/push/test", { method: "POST" });
  const data = await res.json();
  return data.sent ?? 0;
}
