import { useEffect, useState } from "react";
import { API, authFetch } from "../lib/api";
import { STATES } from "../lib/states";
import {
  currentSubscription,
  disableAlerts,
  enableAlerts,
  pushSupported,
  sendTest,
} from "../lib/push";
import SellerLayout from "../components/SellerLayout";

const box = "rounded-2xl border border-cocoa/10 bg-paper/80 p-5";
const input =
  "w-full rounded-xl border border-cocoa/15 bg-paper px-3 py-2 outline-none focus:border-tan";

function Alerts() {
  const [on, setOn] = useState(null); // null = checking
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    currentSubscription()
      .then((sub) =>
        setOn(Boolean(sub) && Notification.permission === "granted"),
      )
      .catch(() => setOn(false));
  }, []);

  async function run(fn, done) {
    setBusy(true);
    setMsg("");
    try {
      await fn();
      if (done) setMsg(done);
    } catch (e) {
      setMsg(e.message);
    } finally {
      setBusy(false);
    }
  }

  const turnOn = () =>
    run(async () => {
      await enableAlerts();
      setOn(true);
    }, "Alerts are on for this phone.");
  const turnOff = () =>
    run(async () => {
      await disableAlerts();
      setOn(false);
    }, "Alerts are off for this phone.");
  const test = () =>
    run(async () => {
      const sent = await sendTest();
      setMsg(
        sent > 0
          ? "Sent. Check your notifications."
          : "Nothing was sent. Turn alerts on again, or check the server keys.",
      );
    });

  return (
    <section className={box}>
      <h2 className="font-display text-xl font-bold">
        Order alerts on this phone
      </h2>
      <p className="mt-1 text-sm text-cocoa/70">
        Get a notification the moment a customer pays. You also get an email.
      </p>
      {!pushSupported() ? (
        <p className="mt-3 text-sm text-rose">
          This browser cannot show alerts. On iPhone, add the Herssentials app
          to your home screen and open it from there.
        </p>
      ) : (
        <div className="mt-4 flex flex-wrap gap-3">
          {on ? (
            <>
              <button
                onClick={test}
                disabled={busy}
                className="foil rounded-full px-5 py-2.5 text-sm font-semibold text-cream disabled:opacity-50"
              >
                Send a test alert
              </button>
              <button
                onClick={turnOff}
                disabled={busy}
                className="rounded-full border border-cocoa/25 px-5 py-2.5 text-sm"
              >
                Turn off
              </button>
            </>
          ) : (
            <button
              onClick={turnOn}
              disabled={busy || on === null}
              className="foil rounded-full px-5 py-2.5 text-sm font-semibold text-cream disabled:opacity-50"
            >
              Turn on alerts
            </button>
          )}
        </div>
      )}
      {msg && <p className="mt-3 text-sm">{msg}</p>}
    </section>
  );
}

function CheckoutRules() {
  const [required, setRequired] = useState(null);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    fetch(`${API}/api/settings/checkout`)
      .then((r) => r.json())
      .then((d) => setRequired(d.requireAccount))
      .catch(() => setMsg("Could not load this setting."));
  }, []);

  async function change(value) {
    setMsg("");
    const res = await authFetch("/api/settings/checkout", {
      method: "PUT",
      body: JSON.stringify({ requireAccount: value }),
    });
    if (res.ok) {
      setRequired(value);
      setMsg("Saved.");
    } else setMsg("Could not save.");
  }

  if (required === null)
    return <section className={box}>{msg || "Loading..."}</section>;
  return (
    <section className={box}>
      <h2 className="font-display text-xl font-bold">Checkout</h2>
      <label className="mt-3 flex items-start gap-3 text-sm">
        <input
          type="checkbox"
          checked={required}
          onChange={(e) => change(e.target.checked)}
          className="mt-0.5 h-5 w-5"
        />
        <span>
          Customers must have an account to check out
          <span className="mt-1 block text-xs text-cocoa/60">
            Off means guests can buy too, and are still invited to create an
            account. Many shoppers leave when forced to sign up, so I suggest
            leaving this off.
          </span>
        </span>
      </label>
      {msg && <p className="mt-3 text-sm">{msg}</p>}
    </section>
  );
}

function TopBar() {
  const [text, setText] = useState(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch(`${API}/api/settings/announcement`)
      .then((r) => r.json())
      .then((d) => setText(d.text))
      .catch(() => setMsg("Could not load the top bar."));
  }, []);

  async function save() {
    setBusy(true);
    setMsg("");
    try {
      const res = await authFetch("/api/settings/announcement", {
        method: "PUT",
        body: JSON.stringify({ text }),
      });
      const data = await res.json().catch(() => ({}));
      setMsg(
        res.ok
          ? "Saved. It shows at the top of every page."
          : data.message || "Could not save.",
      );
    } catch (e) {
      setMsg(e.message);
    } finally {
      setBusy(false);
    }
  }

  if (text === null)
    return <section className={box}>{msg || "Loading..."}</section>;
  return (
    <section className={box}>
      <h2 className="font-display text-xl font-bold">Top bar message</h2>
      <p className="mt-1 text-sm text-cocoa/70">
        The thin brown strip above the menu. Good for offers or news. Leave it
        empty to hide it.
      </p>
      <input
        className={`${input} mt-3`}
        value={text}
        maxLength={120}
        onChange={(e) => setText(e.target.value)}
      />
      <button
        onClick={save}
        disabled={busy}
        className="foil mt-4 rounded-full px-6 py-3 text-sm font-semibold text-cream disabled:opacity-50"
      >
        {busy ? "Saving..." : "Save message"}
      </button>
      {msg && <p className="mt-3 text-sm">{msg}</p>}
    </section>
  );
}

function SizeGuideEditor() {
  const [text, setText] = useState(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch(`${API}/api/settings/size-guide`)
      .then((r) => r.json())
      .then((d) => setText(d.text))
      .catch(() => setMsg("Could not load the size guide."));
  }, []);

  async function save() {
    setBusy(true);
    setMsg("");
    try {
      const res = await authFetch("/api/settings/size-guide", {
        method: "PUT",
        body: JSON.stringify({ text }),
      });
      const data = await res.json().catch(() => ({}));
      setMsg(
        res.ok
          ? "Saved. Customers see it on every product page."
          : data.message || "Could not save.",
      );
    } catch (e) {
      setMsg(e.message);
    } finally {
      setBusy(false);
    }
  }

  if (text === null)
    return <section className={box}>{msg || "Loading size guide..."}</section>;
  return (
    <section className={box}>
      <h2 className="font-display text-xl font-bold">Size guide</h2>
      <p className="mt-1 text-sm text-cocoa/70">
        One line per size, with a comma between each column. The first line is
        the heading. Leave it empty to hide the size guide.
      </p>
      <textarea
        className={`${input} mt-3 font-mono text-sm`}
        rows={8}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={
          "Size, Bust, Waist, Hips\nS, (your measurements here)\nM, (your measurements here)"
        }
      />
      <button
        onClick={save}
        disabled={busy}
        className="foil mt-4 rounded-full px-6 py-3 text-sm font-semibold text-cream disabled:opacity-50"
      >
        {busy ? "Saving..." : "Save size guide"}
      </button>
      {msg && <p className="mt-3 text-sm">{msg}</p>}
    </section>
  );
}

function Delivery() {
  const [fees, setFees] = useState(null); // text values, so typing feels natural
  const [freeAbove, setFreeAbove] = useState("0");
  const [pickupEnabled, setPickupEnabled] = useState(true);
  const [pickupAddress, setPickupAddress] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch(`${API}/api/settings/delivery`)
      .then((r) => r.json())
      .then((d) => {
        setFees(
          Object.fromEntries(STATES.map((s) => [s, String(d.fees[s] ?? 0)])),
        );
        setFreeAbove(String(d.freeAbove));
        setPickupEnabled(d.pickupEnabled);
        setPickupAddress(d.pickupAddress);
      })
      .catch(() => setMsg("Could not load the delivery settings."));
  }, []);

  async function save() {
    setBusy(true);
    setMsg("");
    const body = {
      fees: Object.fromEntries(STATES.map((s) => [s, Number(fees[s])])),
      freeAbove: Number(freeAbove),
      pickupEnabled,
      pickupAddress,
    };
    const bad =
      Object.values(body.fees).some((n) => !Number.isInteger(n) || n < 0) ||
      !Number.isInteger(body.freeAbove) ||
      body.freeAbove < 0;
    if (bad) {
      setBusy(false);
      return setMsg("Use whole numbers only (no commas or letters).");
    }
    try {
      const res = await authFetch("/api/settings/delivery", {
        method: "PUT",
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      setMsg(
        res.ok
          ? "Saved. Customers see the new fees right away."
          : data.message || "Could not save.",
      );
    } catch (e) {
      setMsg(e.message);
    } finally {
      setBusy(false);
    }
  }

  if (!fees)
    return (
      <section className={box}>{msg || "Loading delivery settings..."}</section>
    );
  return (
    <section className={box}>
      <h2 className="font-display text-xl font-bold">Delivery and pickup</h2>

      <label className="mt-4 block text-sm">
        Free delivery on orders from (₦). Use 0 to turn this off.
        <input
          className={`${input} mt-1`}
          inputMode="numeric"
          value={freeAbove}
          onChange={(e) => setFreeAbove(e.target.value)}
        />
      </label>

      <label className="mt-4 flex items-center gap-3 text-sm">
        <input
          type="checkbox"
          checked={pickupEnabled}
          onChange={(e) => setPickupEnabled(e.target.checked)}
          className="h-5 w-5"
        />
        Let customers choose store pickup
      </label>
      {pickupEnabled && (
        <label className="mt-3 block text-sm">
          Pickup address (shown at checkout). Leave empty to share it on
          WhatsApp instead.
          <input
            className={`${input} mt-1`}
            value={pickupAddress}
            onChange={(e) => setPickupAddress(e.target.value)}
          />
        </label>
      )}

      <p className="mt-5 text-sm font-medium">
        Delivery fee for each state (₦)
      </p>
      <div className="mt-2 grid max-h-96 grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
        {STATES.map((s) => (
          <label
            key={s}
            className="flex items-center justify-between gap-3 text-sm"
          >
            <span>{s}</span>
            <input
              className={`${input} w-28 text-right`}
              inputMode="numeric"
              value={fees[s]}
              onChange={(e) => setFees((f) => ({ ...f, [s]: e.target.value }))}
            />
          </label>
        ))}
      </div>

      <button
        onClick={save}
        disabled={busy}
        className="foil mt-5 rounded-full px-6 py-3 text-sm font-semibold text-cream disabled:opacity-50"
      >
        {busy ? "Saving..." : "Save delivery settings"}
      </button>
      {msg && <p className="mt-3 text-sm">{msg}</p>}
    </section>
  );
}

export default function Settings() {
  return (
    <SellerLayout title="Settings" backTo="/seller">
      <div className="space-y-5">
        <Alerts />
        <CheckoutRules />
        <TopBar />
        <Delivery />
        <SizeGuideEditor />
      </div>
    </SellerLayout>
  );
}
