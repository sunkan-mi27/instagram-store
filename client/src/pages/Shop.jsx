import { useEffect, useState } from "react";
import { API } from "../lib/api";
import ProductCard from "../components/ProductCard";
import usePageTitle from "../hooks/usePageTitle";

export default function Shop() {
  usePageTitle("Shop");
  const [products, setProducts] = useState(null);
  const [error, setError] = useState(false);
  const [q, setQ] = useState("");

  useEffect(() => {
    fetch(`${API}/api/products/public`)
      .then((r) => {
        if (!r.ok) throw new Error();
        return r.json();
      })
      .then(setProducts)
      .catch(() => setError(true));
  }, []);

  const shown = products?.filter((p) =>
    p.name.toLowerCase().includes(q.trim().toLowerCase()),
  );

  return (
    <main className="mx-auto max-w-6xl px-6 pt-10">
      <h1 className="font-display text-4xl font-bold md:text-5xl">
        All pieces
      </h1>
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
