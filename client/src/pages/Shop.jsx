import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { CATEGORIES } from "../lib/categories";
import { API } from "../lib/api";
import ProductCard from "../components/ProductCard";
import usePageTitle from "../hooks/usePageTitle";

export default function Shop() {
  usePageTitle("Shop");
  const [products, setProducts] = useState(null);
  const [error, setError] = useState(false);
  const [q, setQ] = useState("");
  const [params, setParams] = useSearchParams();
  const active = CATEGORIES.includes(params.get("c")) ? params.get("c") : "All";

  useEffect(() => {
    fetch(`${API}/api/products/public`)
      .then((r) => {
        if (!r.ok) throw new Error();
        return r.json();
      })
      .then(setProducts)
      .catch(() => setError(true));
  }, []);

  // Only show collections that have something in them
  const collections = products
    ? CATEGORIES.filter((c) => products.some((p) => p.category === c))
    : [];
  const pick = (c) => setParams(c === "All" ? {} : { c });

  const shown = products?.filter(
    (p) =>
      (active === "All" || p.category === active) &&
      p.name.toLowerCase().includes(q.trim().toLowerCase()),
  );

  return (
    <main className="mx-auto max-w-6xl px-6 pt-10">
      <h1 className="font-display text-4xl font-bold md:text-5xl">
        {active === "All" ? "All pieces" : active}
      </h1>
      {collections.length > 0 && (
        <div className="-mx-6 mt-6 flex gap-2 overflow-x-auto px-6 pb-1">
          {["All", ...collections].map((c) => (
            <button
              key={c}
              onClick={() => pick(c)}
              className={`shrink-0 rounded-full px-5 py-2 text-sm font-medium transition ${
                active === c
                  ? "foil text-cream"
                  : "border border-cocoa/25 bg-paper/70"
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      )}
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search outfits"
        className="mt-6 w-full max-w-md rounded-full border border-cocoa/20 bg-paper/80 px-5 py-3 outline-none placeholder:text-cocoa/40 focus:border-tan"
      />

      {error && (
        <p className="mt-10 text-cocoa/70">
          We could not load the shop. Please try again in a moment.
        </p>
      )}
      {!products && !error && (
        <div className="mt-8 grid grid-cols-2 gap-5 md:grid-cols-4">
          {Array.from({ length: 8 }, (_, i) => (
            <div
              key={i}
              className="aspect-[4/5] animate-pulse rounded-2xl bg-sand"
            />
          ))}
        </div>
      )}
      {shown && shown.length === 0 && (
        <p className="mt-10 text-cocoa/70">
          {q ? "No outfits match your search." : "New pieces are coming soon."}
        </p>
      )}
      {shown && shown.length > 0 && (
        <div className="mt-8 grid grid-cols-2 gap-5 md:grid-cols-4">
          {shown.map((p) => (
            <ProductCard key={p.slug} product={p} />
          ))}
        </div>
      )}
    </main>
  );
}
