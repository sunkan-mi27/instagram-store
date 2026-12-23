import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useCustomer } from "../lib/customerContext";
import AuthSheet from "../components/AuthSheet";
import NotifyButton from "../components/NotifyButton";
import usePageTitle from "../hooks/usePageTitle";

const STATUS = {
  PAID: "Paid, being prepared",
  PROCESSING: "Being packed",
  SHIPPED: "On its way",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};
const box = "rounded-2xl border border-cocoa/10 bg-paper/80 p-5";
const field =
  "w-full rounded-xl border border-cocoa/15 bg-paper px-4 py-3 text-cocoa outline-none placeholder:text-cocoa/40 focus:border-tan";

function OrderHistory() {
  const { cfetch } = useCustomer();
  const [orders, setOrders] = useState(null);

  useEffect(() => {
    let cancelled = false;
    cfetch("/api/customers/orders")
      .then((r) => (r.ok ? r.json() : []))
      .then((list) => !cancelled && setOrders(list))
      .catch(() => !cancelled && setOrders([]));
    return () => {
      cancelled = true;
    };
  }, [cfetch]);

  if (!orders) return <p className="text-cocoa/60">Loading your orders...</p>;
  if (orders.length === 0) {
    return (
      <p className="text-cocoa/70">
        No orders yet.{" "}
        <Link to="/shop" className="underline underline-offset-4">
          Start shopping
        </Link>
      </p>
    );
  }
  return (
    <ul className="space-y-3">
      {orders.map((o) => (
        <li key={o.reference} className={box}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-display text-lg font-bold">
                ₦{o.total.toLocaleString()}
              </p>
              <p className="text-xs text-cocoa/60">
                {new Date(o.createdAt).toLocaleDateString()} · {o.reference}
              </p>
            </div>
            <span className="rounded-full border border-tan/40 px-3 py-1 text-xs text-tan">
              {STATUS[o.status] || o.status}
            </span>
          </div>
          <ul className="mt-3 space-y-1 text-sm">
            {o.items.map((i, n) => (
              <li key={n}>
                {i.productName} · Size {i.size} · {i.color} · Qty {i.quantity}
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-cocoa/60">
            {o.deliveryMethod === "PICKUP"
              ? "Store pickup"
              : o.deliveryFee > 0
                ? `Delivery ₦${o.deliveryFee.toLocaleString()}`
                : "Free delivery"}
            {o.discountAmount > 0 &&
              ` · Discount -₦${o.discountAmount.toLocaleString()}`}
          </p>
        </li>
      ))}
    </ul>
  );
}

function ChangePassword() {
  const { cfetch } = useCustomer();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function save() {
    setBusy(true);
    setMsg("");
    try {
      const res = await cfetch("/api/customers/password", {
        method: "POST",
        body: JSON.stringify({ current, next }),
      });
      const data = await res.json().catch(() => ({}));
      setMsg(
        res.ok ? "Password changed." : data.message || "Could not change it.",
      );
      if (res.ok) {
        setCurrent("");
        setNext("");
      }
    } catch {
      setMsg("No connection. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={box}>
      <h2 className="font-display text-xl font-bold">Change password</h2>
      <div className="mt-3 space-y-3">
        <input
          className={field}
          type="password"
          placeholder="Current password"
          autoComplete="current-password"
          value={current}
          onChange={(e) => setCurrent(e.target.value)}
        />
        <input
          className={field}
          type="password"
          placeholder="New password (8+ characters)"
          autoComplete="new-password"
          value={next}
          onChange={(e) => setNext(e.target.value)}
        />
      </div>
      <button
        onClick={save}
        disabled={busy || !current || !next}
        className="foil mt-4 rounded-full px-6 py-3 text-sm font-semibold text-cream disabled:opacity-50"
      >
        {busy ? "Saving..." : "Change password"}
      </button>
      {msg && <p className="mt-3 text-sm">{msg}</p>}
    </section>
  );
}

export default function Account() {
  usePageTitle("My account");
  const { customer, ready, logout } = useCustomer();
  const [showPassword, setShowPassword] = useState(false);

  if (!ready)
    return (
      <main className="mx-auto max-w-md px-6 pt-16 text-cocoa/60">
        Loading...
      </main>
    );

  if (!customer) {
    return (
      <main className="mx-auto max-w-md px-6 pt-10">
        <h1 className="font-display text-4xl font-bold">My account</h1>
        <div className={`${box} mt-6`}>
          <AuthSheet intro="Sign in to see your orders and check out faster." />
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-md px-6 pt-10">
      <h1 className="font-display text-4xl font-bold">
        Hello, {customer.name.split(" ")[0]}
      </h1>
      <p className="mt-1 text-sm text-cocoa/60">{customer.email}</p>

      <h2 className="mt-8 font-display text-2xl font-bold">Your orders</h2>
      <div className="mt-3">
        <OrderHistory />
      </div>

      <section className={`${box} mt-8`}>
        <h2 className="font-display text-xl font-bold">Notifications</h2>
        <p className="mt-1 text-sm text-cocoa/70">
          Hear when your order ships, and when new pieces arrive.
        </p>
        <NotifyButton className="mt-3" label="Turn on notifications" solid />
      </section>

      <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm">
        <button
          onClick={() => setShowPassword((s) => !s)}
          className="underline underline-offset-4"
        >
          {showPassword ? "Hide password settings" : "Change password"}
        </button>
        <button onClick={logout} className="underline underline-offset-4">
          Log out
        </button>
      </div>
      {showPassword && (
        <div className="mt-4">
          <ChangePassword />
        </div>
      )}
    </main>
  );
}
