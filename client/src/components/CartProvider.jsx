import { useCallback, useEffect, useMemo, useState } from "react";
import { CartContext } from "../lib/cartContext";

const KEY = "hs-cart-v1";
const MAX_LINES = 10; // the server accepts at most 10 different items per order
const MAX_QTY = 10;

const valid = (i) =>
  i &&
  Number.isInteger(i.variantId) &&
  Number.isInteger(i.qty) &&
  i.qty > 0 &&
  typeof i.name === "string" &&
  Number.isFinite(i.price);

function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY));
    return Array.isArray(raw) ? raw.filter(valid).slice(0, MAX_LINES) : [];
  } catch {
    return [];
  }
}

// The shopping bag. It lives in the customer's phone, so it survives refreshes and sign-in.
export default function CartProvider({ children }) {
  const [items, setItems] = useState(load);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(items));
    } catch {
      /* private browsing: the bag just won't be remembered */
    }
  }, [items]);

  // Keep other open tabs in step
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === KEY) setItems(load());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const add = useCallback((item, qty = 1) => {
    setItems((prev) => {
      const cap = Math.max(1, Math.min(MAX_QTY, item.stock));
      const at = prev.findIndex((x) => x.variantId === item.variantId);
      if (at >= 0) {
        const next = [...prev];
        next[at] = {
          ...next[at],
          ...item,
          qty: Math.min(cap, next[at].qty + qty),
        };
        return next;
      }
      if (prev.length >= MAX_LINES) return prev;
      return [...prev, { ...item, qty: Math.min(cap, qty) }];
    });
  }, []);

  const setQty = useCallback((variantId, qty) => {
    setItems((prev) =>
      prev.map((i) =>
        i.variantId === variantId
          ? { ...i, qty: Math.max(1, Math.min(MAX_QTY, i.stock, qty)) }
          : i,
      ),
    );
  }, []);

  const remove = useCallback((variantId) => {
    setItems((prev) => prev.filter((i) => i.variantId !== variantId));
  }, []);

  const clear = useCallback(() => setItems([]), []);

  // Apply the latest prices and stock from the server. Sold-out items drop out of the bag.
  const refresh = useCallback((fresh) => {
    const byId = new Map(fresh.map((f) => [f.variantId, f]));
    setItems((prev) =>
      prev.flatMap((i) => {
        const f = byId.get(i.variantId);
        if (!f || f.stock <= 0) return [];
        return [
          {
            ...i,
            name: f.name,
            slug: f.slug,
            price: f.price,
            image: f.image,
            size: f.size,
            color: f.color,
            stock: f.stock,
            qty: Math.min(i.qty, MAX_QTY, f.stock),
          },
        ];
      }),
    );
  }, []);

  const value = useMemo(
    () => ({
      items,
      count: items.reduce((n, i) => n + i.qty, 0),
      total: items.reduce((sum, i) => sum + i.price * i.qty, 0),
      add,
      setQty,
      remove,
      clear,
      refresh,
      drawerOpen,
      openCart: () => setDrawerOpen(true),
      closeCart: () => setDrawerOpen(false),
      checkoutOpen,
      startCheckout: () => {
        setDrawerOpen(false);
        setCheckoutOpen(true);
      },
      closeCheckout: () => setCheckoutOpen(false),
    }),
    [items, add, setQty, remove, clear, refresh, drawerOpen, checkoutOpen],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
