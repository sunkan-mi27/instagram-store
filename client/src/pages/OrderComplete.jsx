import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { API } from "../lib/api";
import { BRAND } from "../lib/brand";
import usePageTitle from "../hooks/usePageTitle";
import { useCart } from "../lib/cartContext";
import NotifyButton from "../components/NotifyButton";

export default function OrderComplete() {
  usePageTitle("Your order");
  const [params] = useSearchParams();
  const reference = params.get("reference") || params.get("trxref");
  const [state, setState] = useState(reference ? "checking" : "missing");
  const [order, setOrder] = useState(null);

  const { clear } = useCart();
  const [attempt, setAttempt] = useState(0);

  // Used by the retry buttons
  const check = () => {
    setState("checking");
    setAttempt((n) => n + 1);
  };

  useEffect(() => {
    if (!reference) return;
    let cancelled = false;
    fetch(`${API}/api/orders/verify/${encodeURIComponent(reference)}`)
      .then((res) => {
        if (!res.ok) throw new Error();
        return res.json();
      })
      .then((data) => {
        if (cancelled) return;
        setOrder(data);
        if (data.status !== "PENDING" && data.status !== "CANCELLED") clear();
        setState(
          data.status === "PENDING"
            ? "pending"
            : data.status === "CANCELLED"
              ? "failed"
              : "paid",
        );
      })
      .catch(() => {
        if (!cancelled) setState("error");
      });
    return () => {
      cancelled = true;
    };
  }, [reference, attempt, clear]);

  return (
    <main className="mx-auto flex min-h-[70vh] max-w-md flex-col items-center justify-center px-6 text-center">
      {state === "checking" && (
        <p className="text-cocoa/70">Confirming your payment...</p>
      )}

      {state === "paid" && (
        <>
          <p className="text-5xl">✔</p>
          <h1 className="mt-4 font-display text-3xl font-bold">Thank you!</h1>
          <p className="mt-3 text-cocoa/70">
            Your payment of ₦{order.total.toLocaleString()} was received.{" "}
            {BRAND} will contact you about{" "}
            {order.deliveryMethod === "PICKUP" ? "your pickup" : "delivery"}.
          </p>
          <ul className="mt-5 w-full space-y-2 text-left text-sm">
            {order.items.map((i, n) => (
              <li
                key={n}
                className="rounded-2xl border border-cocoa/10 bg-cocoa/5 p-3"
              >
                {i.productName} · Size {i.size} · {i.color} · Qty {i.quantity}
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-cocoa/70">
            {order.deliveryMethod === "PICKUP"
              ? "Pickup: we will message you on WhatsApp with the details."
              : `Delivery: ${order.deliveryFee > 0 ? `₦${order.deliveryFee.toLocaleString()}` : "free"}. It takes 3 to 5 days.`}
          </p>
          <NotifyButton
            className="mt-5"
            label="Notify me when it ships"
            orderReference={order.reference}
            solid
          />
          <p className="mt-5 text-xs text-cocoa/50">
            Order reference: {order.reference}
          </p>
        </>
      )}

      {state === "pending" && (
        <>
          <h1 className="font-display text-2xl font-bold">
            We haven't received your payment yet
          </h1>
          <p className="mt-3 text-cocoa/70">
            If you just paid, wait a moment and check again. If you were not
            charged, you can go back and try again.
          </p>
          <button
            onClick={check}
            className="foil mt-5 rounded-full px-6 py-3 font-semibold text-cream"
          >
            Check again
          </button>
        </>
      )}

      {(state === "failed" || state === "error" || state === "missing") && (
        <>
          <h1 className="font-display text-2xl font-bold">
            We couldn't confirm this order
          </h1>
          <p className="mt-3 text-cocoa/70">
            If money left your account, message {BRAND} on Instagram with your
            order reference
            {reference ? ` (${reference})` : ""} and she will help you.
          </p>
          {state === "error" && (
            <button
              onClick={check}
              className="foil mt-5 rounded-full px-6 py-3 font-semibold text-cream"
            >
              Try again
            </button>
          )}
        </>
      )}

      <Link to="/" className="sr-only">
        Home
      </Link>
    </main>
  );
}
