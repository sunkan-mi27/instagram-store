import { API } from "./api";
import { currentSubscription, pushSupported, toBytes } from "./push";

// A customer says yes to notifications on this phone
export async function enableCustomerAlerts({ orderReference, token } = {}) {
  if (!import.meta.env.PROD)
    throw new Error(
      "Notifications only work on the live website, not on localhost.",
    );
  if (!pushSupported()) {
    throw new Error(
      "This browser cannot show notifications. On iPhone, add the app to your home screen first.",
    );
  }
  const permission = await Notification.requestPermission();
  if (permission !== "granted") {
    throw new Error(
      "Notifications are blocked. Allow them for this site in your phone settings, then try again.",
    );
  }
  const reg = await navigator.serviceWorker.ready;
  const { key } = await (await fetch(`${API}/api/push/key`)).json();
  if (!key) throw new Error("Notifications are not available yet.");

  const sub =
    (await reg.pushManager.getSubscription()) ||
    (await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: toBytes(key),
    }));
  await saveSubscription(sub, { orderReference, token });
}

export async function saveSubscription(sub, { orderReference, token } = {}) {
  const { endpoint, keys } = sub.toJSON();
  const res = await fetch(`${API}/api/customer-push/subscribe`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ endpoint, keys, orderReference }),
  });
  if (!res.ok) throw new Error("Could not save your choice. Please try again.");
}

export async function disableCustomerAlerts() {
  const sub = await currentSubscription();
  if (!sub) return;
  await fetch(`${API}/api/customer-push/unsubscribe`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ endpoint: sub.endpoint }),
  });
  await sub.unsubscribe();
}
