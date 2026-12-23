import { useEffect, useState } from "react";
import { useCustomer } from "../lib/customerContext";
import { currentSubscription, pushSupported } from "../lib/push";
import {
  disableCustomerAlerts,
  enableCustomerAlerts,
  saveSubscription,
} from "../lib/customerPush";

// Asks for notifications only when tapped, never on its own.
// With an orderReference, shipping updates for that order come to this phone.
export default function NotifyButton({
  label = "Get notifications",
  orderReference,
  solid = false,
  className = "",
}) {
  const { token } = useCustomer();
  const [on, setOn] = useState(null); // null = still checking
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    if (!pushSupported()) return;
    let cancelled = false;
    currentSubscription()
      .then(async (sub) => {
        const granted = Boolean(sub) && Notification.permission === "granted";
        // Already allowed on this phone: quietly link this order so its updates arrive
        if (granted && orderReference)
          await saveSubscription(sub, { orderReference, token }).catch(
            () => {},
          );
        if (!cancelled) setOn(granted);
      })
      .catch(() => !cancelled && setOn(false));
    return () => {
      cancelled = true;
    };
  }, [orderReference, token]);

  if (!pushSupported() || on === null) return null;

  async function turnOn() {
    setBusy(true);
    setMsg("");
    try {
      await enableCustomerAlerts({ orderReference, token });
      setOn(true);
    } catch (e) {
      setMsg(e.message);
    } finally {
      setBusy(false);
    }
  }
  async function turnOff() {
    setBusy(true);
    try {
      await disableCustomerAlerts();
      setOn(false);
    } finally {
      setBusy(false);
    }
  }

  const look = solid
    ? "foil rounded-full px-6 py-3 text-sm font-semibold text-cream disabled:opacity-50"
    : "underline underline-offset-4 hover:no-underline";

  return (
    <div className={className}>
      {on ? (
        <p className="text-sm">
          Notifications are on.{" "}
          <button
            onClick={turnOff}
            disabled={busy}
            className="underline underline-offset-4"
          >
            Turn off
          </button>
        </p>
      ) : (
        <button onClick={turnOn} disabled={busy} className={look}>
          {busy ? "One moment..." : label}
        </button>
      )}
      {msg && <p className="mt-2 text-xs text-rose">{msg}</p>}
    </div>
  );
}
