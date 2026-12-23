import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { API } from "../lib/api";
import { useCart } from "../lib/cartContext";
import { BRAND, waLink } from "../lib/brand";
import CheckoutSheet from "./CheckoutSheet";

// What changed since the customer added things, in plain words
function describeChanges(items, fresh) {
  const byId = new Map(fresh.map((f) => [f.variantId, f]));
  const gone = [];
  let priceChanged = false;
  let qtyChanged = false;
  for (const i of items) {
    const f = byId.get(i.variantId);
    if (!f || f.stock <= 0) gone.push(i.name);
    else {
      if (f.price !== i.price) priceChanged = true;
      if (i.qty > f.stock) qtyChanged = true;
    }
  }
  const parts = [];
  if (gone.length) parts.push(`${gone.join(", ")} sold out and was removed.`);
  if (priceChanged) parts.push("Some prices were updated.");
  if (qtyChanged) parts.push("Quantities were adjusted to what is in stock.");
  return parts.join(" ");
}

export default function CartDrawer() {
  const {
    items,
    total,
    count,
    drawerOpen,
    closeCart,
    setQty,
    remove,
    refresh,
    checkoutOpen,
    closeCheckout,
    startCheckout,
  } = useCart();
  const [notice, setNotice] = useState("");

  // The effect below must look at the latest bag without re-running on every change
  const itemsRef = useRef(items);
  useEffect(() => {
    itemsRef.current = items;
  });

  // Each time the bag opens, check the latest prices and stock
  useEffect(() => {
    if (!drawerOpen) return;
    const current = itemsRef.current;
    if (current.length === 0) return;
    let cancelled = false;
    fetch(
      `${API}/api/products/cart-items?ids=${current.map((i) => i.variantId).join(",")}`,
    )
      .then((r) => (r.ok ? r.json() : null))
      .then((fresh) => {
        if (cancelled || !fresh) return;
        setNotice(describeChanges(current, fresh));
        refresh(fresh);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [drawerOpen, refresh]);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e) => {
      if (e.key === "Escape") closeCart();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawerOpen, closeCart]);

  return (
    <>
      <AnimatePresence>
        {drawerOpen && (
          <motion.div
            key="bag"
            className="fixed inset-0 z-50"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div
              className="absolute inset-0 bg-cocoa/50 backdrop-blur-sm"
              onClick={closeCart}
            />
            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label="Your bag"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              className="absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-paper shadow-2xl shadow-cocoa/40"
            >
              <div className="flex items-center justify-between border-b border-cocoa/10 px-6 py-5">
                <h2 className="font-display text-2xl font-bold">
                  Your bag{" "}
                  {count > 0 && <span className="text-tan">({count})</span>}
                </h2>
                <button
                  onClick={closeCart}
                  className="text-sm underline underline-offset-4"
                >
                  Close
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-6 py-4">
                {notice && (
                  <p className="mb-4 rounded-2xl bg-sand/70 p-3 text-sm">
                    {notice}
                  </p>
                )}

                {items.length === 0 ? (
                  <div className="mt-16 text-center">
                    <p className="font-display text-2xl font-bold">
                      Your bag is empty
                    </p>
                    <p className="mt-2 text-sm text-cocoa/70">
                      Find something you love.
                    </p>
                    <Link
                      to="/shop"
                      onClick={closeCart}
                      className="foil mt-6 inline-block rounded-full px-7 py-3 font-semibold text-cream"
                    >
                      Shop the collection
                    </Link>
                  </div>
                ) : (
                  <ul className="divide-y divide-cocoa/10">
                    {items.map((i) => (
                      <li key={i.variantId} className="flex gap-4 py-4">
                        <Link
                          to={`/p/${i.slug}`}
                          onClick={closeCart}
                          className="shrink-0"
                        >
                          <div
                            className="h-28 w-22 overflow-hidden rounded-xl bg-sand"
                            style={{ width: "5.5rem" }}
                          >
                            {i.image && (
                              <img
                                src={i.image}
                                alt={i.name}
                                className="h-full w-full object-cover"
                              />
                            )}
                          </div>
                        </Link>
                        <div className="flex min-w-0 flex-1 flex-col">
                          <Link
                            to={`/p/${i.slug}`}
                            onClick={closeCart}
                            className="truncate font-medium"
                          >
                            {i.name}
                          </Link>
                          <p className="text-sm text-cocoa/60">
                            Size {i.size} · {i.color}
                          </p>
                          <p className="mt-1 font-display font-bold">
                            ₦{(i.price * i.qty).toLocaleString()}
                          </p>
                          <div className="mt-auto flex items-center justify-between pt-2">
                            <div className="flex items-center gap-3">
                              <button
                                onClick={() => setQty(i.variantId, i.qty - 1)}
                                disabled={i.qty <= 1}
                                aria-label="Less"
                                className="h-8 w-8 rounded-full border border-cocoa/20 disabled:opacity-30"
                              >
                                −
                              </button>
                              <span className="w-4 text-center text-sm">
                                {i.qty}
                              </span>
                              <button
                                onClick={() => setQty(i.variantId, i.qty + 1)}
                                disabled={i.qty >= Math.min(10, i.stock)}
                                aria-label="More"
                                className="h-8 w-8 rounded-full border border-cocoa/20 disabled:opacity-30"
                              >
                                +
                              </button>
                            </div>
                            <button
                              onClick={() => remove(i.variantId)}
                              className="text-xs text-cocoa/60 underline underline-offset-4"
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {items.length > 0 && (
                <div className="border-t border-cocoa/10 px-6 py-5">
                  <div className="flex items-baseline justify-between">
                    <span className="text-sm text-cocoa/70">Subtotal</span>
                    <span className="font-display text-2xl font-bold">
                      ₦{total.toLocaleString()}
                    </span>
                  </div>
                  <button
                    onClick={startCheckout}
                    className="foil mt-4 w-full rounded-full py-3.5 font-semibold text-cream"
                  >
                    Checkout
                  </button>
                  <a
                    href={waLink(
                      `Hello ${BRAND}, I would like to order:\n` +
                        items
                          .map(
                            (i) =>
                              `- ${i.name}, Size ${i.size}, ${i.color}, Qty ${i.qty}`,
                          )
                          .join("\n") +
                        `\nSubtotal: ₦${total.toLocaleString()}`,
                    )}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-3 block rounded-full border border-cocoa/30 py-3 text-center text-sm font-semibold"
                  >
                    Order this bag on WhatsApp
                  </a>
                  <button
                    onClick={closeCart}
                    className="mt-3 w-full text-center text-sm underline underline-offset-4"
                  >
                    Continue shopping
                  </button>
                </div>
              )}
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {checkoutOpen && items.length > 0 && (
        <CheckoutSheet items={items} onClose={closeCheckout} />
      )}
    </>
  );
}
