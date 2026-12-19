import { useState } from "react";
import { motion } from "motion/react";
import { API } from "../lib/api";

const field =
  "w-full rounded-xl border border-cocoa/15 bg-paper/80 px-4 py-3 text-cocoa outline-none placeholder:text-cocoa/40 focus:border-tan";

export default function CheckoutSheet({ items, onClose }) {
  const [form, setForm] = useState({
    customerName: "",
    customerPhone: "",
    customerEmail: "",
    address: "",
    city: "",
    state: "",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const total = items.reduce((sum, i) => sum + i.price * i.qty, 0);

  async function pay() {
    setError("");
    setBusy(true);
    try {
      const res = await fetch(`${API}/api/orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          items: items.map((i) => ({
            variantId: i.variantId,
            quantity: i.qty,
          })),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok)
        throw new Error(
          data.message || "Something went wrong. Please try again.",
        );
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

  return (
    <div className="fixed inset-0 z-20 flex items-end justify-center bg-cocoa/50 backdrop-blur-sm">
      <motion.div
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-[2rem] border border-cocoa/10 bg-paper p-6"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold">Delivery details</h2>
          <button onClick={onClose} className="text-sm text-cocoa/60 underline">
            Close
          </button>
        </div>

        <ul className="mt-3 space-y-1 rounded-2xl border border-tan/30 bg-cocoa/5 p-3 text-sm">
          {items.map((i) => (
            <li key={i.variantId}>
              {i.name} · Size {i.size} · {i.color} · Qty {i.qty}
            </li>
          ))}
        </ul>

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
            <input
              className={field}
              placeholder="State"
              value={form.state}
              onChange={set("state")}
            />
          </div>
        </div>

        {error && (
          <p className="mt-4 rounded-xl bg-cocoa/5 p-3 text-sm text-rose">
            {error}
          </p>
        )}

        <button
          onClick={pay}
          disabled={busy}
          className="foil mt-5 w-full rounded-full py-3.5 font-semibold text-cream disabled:opacity-50"
        >
          {busy ? "Opening payment..." : `Pay ₦${total.toLocaleString()}`}
        </button>
        <p className="mt-3 text-center text-xs text-cocoa/50">
          Payment is handled securely by Paystack. We never see your card
          details.
        </p>
      </motion.div>
    </div>
  );
}
