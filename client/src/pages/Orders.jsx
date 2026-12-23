import { useEffect, useState } from "react";
import { authFetch } from "../lib/api";
import SellerLayout from "../components/SellerLayout";

const STATUS_LABEL = {
  PAID: "Paid, ready to pack",
  PROCESSING: "Packing",
  SHIPPED: "Shipped",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};
const NEXT = [
  ["PROCESSING", "Packing"],
  ["SHIPPED", "Shipped"],
  ["DELIVERED", "Delivered"],
];

export default function Orders() {
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    authFetch("/api/orders")
      .then((r) => {
        if (!r.ok) throw new Error("Could not load orders");
        return r.json();
      })
      .then(setOrders)
      .catch((e) => setError(e.message));
  }, []);

  async function setStatus(id, status) {
    if (
      status === "CANCELLED" &&
      !window.confirm(
        "Cancel this order? Refund the customer in your Paystack dashboard.",
      )
    )
      return;
    try {
      const res = await authFetch(`/api/orders/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error("Could not update the order");
      const updated = await res.json();
      setOrders((list) => list.map((o) => (o.id === id ? updated : o)));
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <SellerLayout title="Orders" backTo="/seller">
      {error && (
        <p className="mb-4 rounded-2xl bg-paper/80 p-4 text-rose">{error}</p>
      )}
      {!orders && !error && <p className="text-cocoa/60">Loading...</p>}
      {orders && orders.length === 0 && (
        <p className="text-cocoa/60">No paid orders yet.</p>
      )}

      <div className="space-y-4">
        {orders?.map((o) => (
          <div
            key={o.id}
            className="rounded-2xl border border-cocoa/10 bg-paper/80 p-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-semibold">{o.customerName}</p>
                <p className="text-xs text-cocoa/50">
                  {new Date(o.createdAt).toLocaleString()} · {o.reference}
                </p>
              </div>
              <span className="rounded-full border border-tan/40 px-3 py-1 text-xs text-tan">
                {STATUS_LABEL[o.status] || o.status}
              </span>
            </div>

            <ul className="mt-3 space-y-1 text-sm">
              {o.items.map((i) => (
                <li key={i.id}>
                  {i.productName} · Size {i.size} · {i.color} · Qty {i.quantity}
                </li>
              ))}
            </ul>
            <p className="mt-2 font-display text-lg font-bold">
              ₦{o.total.toLocaleString()}
              <span className="ml-2 font-sans text-xs font-normal text-cocoa/60">
                {o.deliveryMethod === "PICKUP"
                  ? "Store pickup"
                  : o.deliveryFee > 0
                    ? `includes ₦${o.deliveryFee.toLocaleString()} delivery`
                    : "free delivery"}
              </span>
            </p>

            {o.discountAmount > 0 && (
              <p className="text-xs text-cocoa/60">
                Code {o.discountCode} took off ₦
                {o.discountAmount.toLocaleString()}
              </p>
            )}
            <div className="mt-3 text-sm text-cocoa/80">
              <p>
                <a className="underline" href={`tel:${o.customerPhone}`}>
                  {o.customerPhone}
                </a>
                {o.customerEmail && ` · ${o.customerEmail}`}
              </p>
              <p>
                {o.deliveryMethod === "PICKUP"
                  ? "Customer will collect from the store"
                  : `${o.address}, ${o.city}, ${o.state}`}
              </p>
            </div>

            {o.status !== "CANCELLED" && o.status !== "DELIVERED" && (
              <div className="mt-4 flex flex-wrap gap-2">
                {NEXT.filter(([s]) => s !== o.status).map(([s, label]) => (
                  <button
                    key={s}
                    onClick={() => setStatus(o.id, s)}
                    className="rounded-full border border-cocoa/15 px-3 py-1.5 text-sm"
                  >
                    Mark {label.toLowerCase()}
                  </button>
                ))}
                <button
                  onClick={() => setStatus(o.id, "CANCELLED")}
                  className="rounded-full border border-rose/40 px-3 py-1.5 text-sm text-rose"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </SellerLayout>
  );
}
