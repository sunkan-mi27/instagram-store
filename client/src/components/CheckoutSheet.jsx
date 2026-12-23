import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { API } from "../lib/api";
import { STATES } from "../lib/states";
import { useCustomer } from "../lib/customerContext";
import AuthSheet from "./AuthSheet";

const field =
  "w-full rounded-xl border border-cocoa/15 bg-paper/80 px-4 py-3 text-cocoa outline-none placeholder:text-cocoa/40 focus:border-tan";

// Same rule the server uses. The server always works out the real fee itself.
function feeFor(d, method, state, subtotal) {
  if (!d) return null;
  if (method === "PICKUP") return d.pickupEnabled ? 0 : null;
  if (!state) return null;
  if (d.freeAbove > 0 && subtotal >= d.freeAbove) return 0;
  return Number.isInteger(d.fees[state]) ? d.fees[state] : null;
}

export default function CheckoutSheet({ items, onClose }) {
  const { customer, ready, cfetch } = useCustomer();
  const [form, setForm] = useState({
    customerName: customer?.name ?? "",
    customerPhone: customer?.phone ?? "",
    customerEmail: customer?.email ?? "",
    address: "",
    city: "",
    state: "",
  });
  const [method, setMethod] = useState("DELIVERY");
  const [delivery, setDelivery] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [code, setCode] = useState("");
  const [applied, setApplied] = useState(null); // { code, amount }
  const [codeMsg, setCodeMsg] = useState("");
  const [guest, setGuest] = useState(false);
  const [rules, setRules] = useState(null); // { requireAccount }

  useEffect(() => {
    fetch(`${API}/api/settings/checkout`)
      .then((r) => (r.ok ? r.json() : { requireAccount: false }))
      .then(setRules)
      .catch(() => setRules({ requireAccount: false }));
  }, []);

  // Not signed in and not (yet) a guest: ask first. The bag is kept either way.
  const needAuth = ready && rules !== null && !customer && !guest;

  useEffect(() => {
    fetch(`${API}/api/settings/delivery`)
      .then((r) => (r.ok ? r.json() : null))
      .then(setDelivery)
      .catch(() => {});
  }, []);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const subtotal = items.reduce((sum, i) => sum + i.price * i.qty, 0);
  const fee = feeFor(delivery, method, form.state, subtotal);
  const discount = applied?.amount ?? 0;
  const total = subtotal - discount + (fee ?? 0);
  const pickup = method === "PICKUP";

  async function applyCode() {
    setCodeMsg("");
    try {
      const res = await fetch(`${API}/api/discounts/check`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, subtotal }),
      });
      const data = await res.json();
      if (data.valid) {
        setApplied({ code: data.code, amount: data.amount });
        setCode("");
      } else {
        setApplied(null);
        setCodeMsg(data.message || "That code is not valid");
      }
    } catch {
      setCodeMsg("Could not check the code. Try again.");
    }
  }

  async function pay() {
    setError("");
    setBusy(true);
    try {
      const res = await cfetch("/api/orders", {
        method: "POST",
        body: JSON.stringify({
          ...form,
          deliveryMethod: method,
          discountCode: applied?.code ?? "",
          items: items.map((i) => ({
            variantId: i.variantId,
            quantity: i.qty,
          })),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data.code === "LOGIN_REQUIRED") setRules({ requireAccount: true });
        throw new Error(
          data.message || "Something went wrong. Please try again.",
        );
      }
      window.location.assign(data.authorizationUrl); // Paystack's secure payment page
    } catch (err) {
      setError(
        err instanceof TypeError
          ? "No connection. Check your internet and try again."
          : err.message,
      );
      setBusy(false);
    }
  }

  const choice = (value, label) => (
    <button
      type="button"
      onClick={() => setMethod(value)}
      className={`flex-1 rounded-full py-2.5 text-sm font-medium transition ${
        method === value ? "foil text-cream" : "border border-cocoa/25"
      }`}
    >
      {label}
    </button>
  );

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-cocoa/50 backdrop-blur-sm md:items-center">
      <motion.div
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-[2rem] border border-cocoa/10 bg-paper p-6 md:rounded-[2rem]"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold">Checkout</h2>
          <button onClick={onClose} className="text-sm text-cocoa/60 underline">
            Close
          </button>
        </div>

        {!customer && !guest && (!ready || rules === null) ? (
          <p className="mt-6 text-cocoa/60">One moment...</p>
        ) : needAuth ? (
          <div className="mt-4">
            <AuthSheet
              intro={
                rules.requireAccount
                  ? "Create an account or log in to check out. Your bag is saved."
                  : "Create an account to track your order and check out faster next time. Your bag is saved."
              }
              onDone={(c) =>
                setForm((f) => ({
                  ...f,
                  customerName: c.name,
                  customerEmail: c.email,
                  customerPhone: c.phone || f.customerPhone,
                }))
              }
              onGuest={rules.requireAccount ? undefined : () => setGuest(true)}
            />
          </div>
        ) : (
          <>
            <ul className="mt-3 space-y-1 rounded-2xl border border-tan/30 bg-cocoa/5 p-3 text-sm">
              {items.map((i) => (
                <li key={i.variantId}>
                  {i.name} · Size {i.size} · {i.color} · Qty {i.qty}
                </li>
              ))}
            </ul>

            {delivery?.pickupEnabled && (
              <div className="mt-4 flex gap-2">
                {choice("DELIVERY", "Delivery")}
                {choice("PICKUP", "Pickup")}
              </div>
            )}

            <div className="mt-4 space-y-3">
              <input
                className={field}
                placeholder="Full name"
                autoComplete="name"
                value={form.customerName}
                onChange={set("customerName")}
              />
              <input
                className={field}
                placeholder="Phone number"
                inputMode="tel"
                autoComplete="tel"
                value={form.customerPhone}
                onChange={set("customerPhone")}
              />
              <input
                className={field}
                placeholder="Email (for your receipt)"
                type="email"
                autoComplete="email"
                value={form.customerEmail}
                onChange={set("customerEmail")}
              />
              {pickup ? (
                <p className="rounded-xl bg-sand/60 p-3 text-sm">
                  {delivery?.pickupAddress
                    ? `Pick up at: ${delivery.pickupAddress}`
                    : "We will message you on WhatsApp with the pickup address and time."}
                </p>
              ) : (
                <>
                  <input
                    className={field}
                    placeholder="Delivery address"
                    autoComplete="street-address"
                    value={form.address}
                    onChange={set("address")}
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      className={field}
                      placeholder="City"
                      value={form.city}
                      onChange={set("city")}
                    />
                    <select
                      className={field}
                      value={form.state}
                      onChange={set("state")}
                      aria-label="State"
                    >
                      <option value="">State</option>
                      {STATES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              )}
            </div>

            <div className="mt-4">
              {applied ? (
                <p className="flex items-center justify-between rounded-xl bg-sand/60 px-4 py-2.5 text-sm">
                  <span>
                    Code <strong>{applied.code}</strong> applied
                  </span>
                  <button
                    onClick={() => setApplied(null)}
                    className="underline"
                  >
                    Remove
                  </button>
                </p>
              ) : (
                <div className="flex gap-2">
                  <input
                    className={field}
                    placeholder="Discount code"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={applyCode}
                    disabled={!code.trim()}
                    className="shrink-0 rounded-xl border border-cocoa/30 px-4 text-sm font-medium disabled:opacity-40"
                  >
                    Apply
                  </button>
                </div>
              )}
              {codeMsg && <p className="mt-2 text-sm text-rose">{codeMsg}</p>}
            </div>

            <div className="mt-5 space-y-1 border-t border-cocoa/10 pt-4 text-sm">
              <div className="flex justify-between">
                <span className="text-cocoa/70">Items</span>
                <span>₦{subtotal.toLocaleString()}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between">
                  <span className="text-cocoa/70">Discount</span>
                  <span>-₦{discount.toLocaleString()}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-cocoa/70">
                  {pickup ? "Pickup" : "Delivery"}
                </span>
                <span>
                  {fee === null
                    ? "Choose your state"
                    : fee === 0
                      ? "Free"
                      : `₦${fee.toLocaleString()}`}
                </span>
              </div>
              {!pickup &&
                delivery?.freeAbove > 0 &&
                subtotal < delivery.freeAbove && (
                  <p className="pt-1 text-xs text-tan">
                    Free delivery on orders of ₦
                    {delivery.freeAbove.toLocaleString()} and above
                  </p>
                )}
              <div className="flex items-baseline justify-between pt-2">
                <span className="font-medium">Total</span>
                <span className="font-display text-2xl font-bold">
                  ₦{total.toLocaleString()}
                </span>
              </div>
            </div>

            {error && (
              <p className="mt-4 rounded-xl bg-cocoa/5 p-3 text-sm text-rose">
                {error}
              </p>
            )}

            <button
              onClick={pay}
              disabled={busy || fee === null}
              className="foil mt-5 w-full rounded-full py-3.5 font-semibold text-cream disabled:opacity-50"
            >
              {busy
                ? "Opening payment..."
                : fee === null
                  ? "Choose your state"
                  : `Pay ₦${total.toLocaleString()}`}
            </button>
            <p className="mt-3 text-center text-xs text-cocoa/50">
              Payment is handled securely by Paystack. We never see your card
              details.
            </p>
          </>
        )}
      </motion.div>
    </div>
  );
}
