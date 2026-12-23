import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { authFetch } from "../lib/api";
import SellerLayout from "../components/SellerLayout";

const totalStock = (p) => p.variants.reduce((sum, v) => sum + v.stock, 0);
const pill = "rounded-full border border-cocoa/15 px-3 py-1.5 text-sm";
const naira = (n) => `₦${n.toLocaleString()}`;

function SalesStats() {
  const [s, setS] = useState(null);
  useEffect(() => {
    authFetch("/api/stats")
      .then((r) => (r.ok ? r.json() : null))
      .then(setS)
      .catch(() => {});
  }, []);
  if (!s) return null;

  const cards = [
    ["Today", s.today],
    ["Last 7 days", s.week],
    ["Last 30 days", s.month],
    ["All time", s.all],
  ];
  return (
    <section className="mb-6">
      {s.toPack > 0 && (
        <Link
          to="/seller/orders"
          className="mb-3 block rounded-2xl bg-cocoa p-4 text-center font-medium text-cream"
        >
          {s.toPack} paid {s.toPack === 1 ? "order is" : "orders are"} waiting
          to be packed
        </Link>
      )}
      <div className="grid grid-cols-2 gap-3">
        {cards.map(([label, v]) => (
          <div key={label} className="rounded-2xl bg-paper/80 p-4">
            <p className="text-sm text-cocoa/60">{label}</p>
            <p className="mt-1 font-display text-2xl font-bold">
              {naira(v.revenue)}
            </p>
            <p className="text-xs text-cocoa/60">
              {v.orders} {v.orders === 1 ? "order" : "orders"}
            </p>
          </div>
        ))}
      </div>
      <p className="mt-2 text-xs text-cocoa/50">
        Money customers paid, delivery included. Cancelled orders are left out.
      </p>

      {s.bestSellers.length > 0 && (
        <div className="mt-4 rounded-2xl bg-paper/80 p-4">
          <p className="font-display text-lg font-bold">
            Best sellers, last 30 days
          </p>
          <ol className="mt-2 space-y-1 text-sm">
            {s.bestSellers.map((b, i) => (
              <li key={b.name} className="flex justify-between gap-3">
                <span className="truncate">
                  {i + 1}. {b.name}
                </span>
                <span className="shrink-0 text-cocoa/70">
                  {b.quantity} sold · {naira(b.revenue)}
                </span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </section>
  );
}

export default function Dashboard() {
  const [products, setProducts] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [copied, setCopied] = useState(null);

  useEffect(() => {
    authFetch("/api/products")
      .then((r) => {
        if (!r.ok)
          throw new Error(
            "Could not load your products. Refresh and try again.",
          );
        return r.json();
      })
      .then(setProducts)
      .catch((e) => setError(e.message));
  }, []);

  async function copyLink(p) {
    const url = `${window.location.origin}/p/${p.slug}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(p.id);
      setTimeout(() => setCopied(null), 1800);
    } catch {
      window.prompt("Copy this link", url);
    }
  }

  async function toggleHidden(p) {
    setError("");
    try {
      const res = await authFetch(`/api/products/${p.id}`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: !p.isActive }),
      });
      if (!res.ok) throw new Error("Could not update that product. Try again.");
      setProducts((list) =>
        list.map((x) => (x.id === p.id ? { ...x, isActive: !p.isActive } : x)),
      );
    } catch (err) {
      setError(err.message);
    }
  }

  async function remove(p) {
    if (!window.confirm(`Delete "${p.name}"? This cannot be undone.`)) return;
    setError("");
    setNotice("");
    try {
      const res = await authFetch(`/api/products/${p.id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Could not delete that product. Try again.");
      const { result } = await res.json();
      if (result === "deleted") {
        setProducts((list) => list.filter((x) => x.id !== p.id));
      } else {
        // Customers have ordered it, so it is hidden and her order records stay complete
        setProducts((list) =>
          list.map((x) => (x.id === p.id ? { ...x, isActive: false } : x)),
        );
        setNotice(
          `"${p.name}" has past orders, so it was hidden instead of deleted. Your order records stay complete.`,
        );
      }
    } catch (err) {
      setError(err.message);
    }
  }

  const live = products ? products.filter((p) => p.isActive) : [];
  const soldOut = live.filter((p) => totalStock(p) === 0).length;

  return (
    <SellerLayout title="Your products">
      {error && (
        <p className="mb-4 rounded-2xl bg-paper/80 p-4 text-rose">{error}</p>
      )}
      {notice && (
        <p className="mb-4 rounded-2xl bg-sand/70 p-4 text-sm">{notice}</p>
      )}
      {!products && !error && <p className="text-cocoa/60">Loading...</p>}

      {products && (
        <>
          <SalesStats />

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-paper/80 p-4">
              <p className="font-display text-3xl font-bold">{live.length}</p>
              <p className="text-sm text-cocoa/60">On sale</p>
            </div>
            <div className="rounded-2xl bg-paper/80 p-4">
              <p className="font-display text-3xl font-bold">{soldOut}</p>
              <p className="text-sm text-cocoa/60">Sold out</p>
            </div>
          </div>

          <Link
            to="/seller/new"
            className="foil mt-4 block rounded-full py-3.5 text-center font-semibold text-cream"
          >
            Add a product
          </Link>

          <div className="mt-3 grid grid-cols-3 gap-3 text-center text-sm">
            {[
              ["/seller/orders", "Orders"],
              ["/seller/discounts", "Discount codes"],
              ["/seller/banners", "Banners"],
              ["/seller/customers", "Customers"],
              ["/seller/notify", "Notifications"],
              ["/seller/settings", "Settings"],
            ].map(([to, label]) => (
              <Link
                key={to}
                to={to}
                className="rounded-2xl border border-cocoa/15 bg-paper/60 py-3"
              >
                {label}
              </Link>
            ))}
          </div>

          {products.length === 0 ? (
            <p className="mt-8 rounded-2xl bg-paper/80 p-5 text-cocoa/70">
              No products yet. Add your first piece and you&apos;ll get a link
              to put on its Instagram post.
            </p>
          ) : (
            <ul className="mt-6 space-y-3">
              {products.map((p) => {
                const stock = totalStock(p);
                return (
                  <li
                    key={p.id}
                    className={`flex gap-4 rounded-2xl bg-paper/80 p-3 ${p.isActive ? "" : "opacity-60"}`}
                  >
                    {p.images[0] ? (
                      <img
                        src={p.images[0]}
                        alt=""
                        loading="lazy"
                        className="h-24 w-20 rounded-xl object-cover"
                      />
                    ) : (
                      <div className="flex h-24 w-20 items-center justify-center rounded-xl bg-sand">
                        <span className="foil foil-text font-display text-3xl font-bold">
                          {p.name[0]}
                        </span>
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-display text-lg font-bold">
                        {p.name}
                      </p>
                      <p className="text-tan">₦{p.price.toLocaleString()}</p>
                      <p
                        className={`text-sm ${!p.isActive || stock === 0 ? "text-rose" : "text-cocoa/60"}`}
                      >
                        {!p.isActive
                          ? "Hidden from customers"
                          : stock === 0
                            ? "Sold out"
                            : `${stock} in stock`}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        <Link to={`/seller/edit/${p.id}`} className={pill}>
                          Edit
                        </Link>
                        {p.isActive && (
                          <button onClick={() => copyLink(p)} className={pill}>
                            {copied === p.id ? "Copied" : "Copy link"}
                          </button>
                        )}
                        {p.isActive && (
                          <a
                            href={`/p/${p.slug}`}
                            target="_blank"
                            rel="noreferrer"
                            className={pill}
                          >
                            View
                          </a>
                        )}
                        <button
                          onClick={() => toggleHidden(p)}
                          className={pill}
                        >
                          {p.isActive ? "Hide" : "Show"}
                        </button>
                        <button
                          onClick={() => remove(p)}
                          className={`${pill} border-rose/40 text-rose`}
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </SellerLayout>
  );
}
