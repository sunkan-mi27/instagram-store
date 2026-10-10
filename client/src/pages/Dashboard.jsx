import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { authFetch } from "../lib/api";
import SellerLayout from "../components/SellerLayout";

const totalStock = (p) => p.variants.reduce((sum, v) => sum + v.stock, 0);
const pill = "rounded-full border border-white/15 px-3 py-1.5 text-sm";

export default function Dashboard() {
  const [products, setProducts] = useState(null);
  const [error, setError] = useState("");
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

  const live = products ? products.filter((p) => p.isActive) : [];
  const soldOut = live.filter((p) => totalStock(p) === 0).length;

  return (
    <SellerLayout title="Your products">
      {error && (
        <p className="mb-4 rounded-2xl bg-night/60 p-4 text-rose">{error}</p>
      )}
      {!products && !error && <p className="text-ivory/60">Loading...</p>}

      {products && (
        <>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-night/60 p-4">
              <p className="font-display text-3xl font-bold">{live.length}</p>
              <p className="text-sm text-ivory/60">On sale</p>
            </div>
            <div className="rounded-2xl bg-night/60 p-4">
              <p className="font-display text-3xl font-bold">{soldOut}</p>
              <p className="text-sm text-ivory/60">Sold out</p>
            </div>
          </div>

          <Link
            to="/seller/new"
            className="foil mt-4 block rounded-full py-3.5 text-center font-semibold text-night"
          >
            Add a product
          </Link>

          {products.length === 0 ? (
            <p className="mt-8 rounded-2xl bg-night/60 p-5 text-ivory/70">
              No products yet. Add your first piece and you'll get a link to put
              on its Instagram post.
            </p>
          ) : (
            <ul className="mt-6 space-y-3">
              {products.map((p) => {
                const stock = totalStock(p);
                return (
                  <li
                    key={p.id}
                    className={`flex gap-4 rounded-2xl bg-night/60 p-3 ${p.isActive ? "" : "opacity-60"}`}
                  >
                    {p.images[0] ? (
                      <img
                        src={p.images[0]}
                        alt=""
                        loading="lazy"
                        className="h-24 w-20 rounded-xl object-cover"
                      />
                    ) : (
                      <div className="flex h-24 w-20 items-center justify-center rounded-xl bg-plum">
                        <span className="foil foil-text font-display text-3xl font-bold">
                          {p.name[0]}
                        </span>
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-display text-lg font-bold">
                        {p.name}
                      </p>
                      <p className="text-gold">₦{p.price.toLocaleString()}</p>
                      <p
                        className={`text-sm ${!p.isActive || stock === 0 ? "text-rose" : "text-ivory/60"}`}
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
