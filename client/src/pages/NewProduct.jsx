import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { authFetch } from "../lib/api";
import { uploadImage } from "../lib/upload";
import SellerLayout from "../components/SellerLayout";

const field =
  "w-full rounded-xl border border-white/15 bg-night/60 px-4 py-3 text-ivory placeholder:text-ivory/40 outline-none focus:border-gold";
const MAX_PHOTOS = 5;

export default function NewProduct() {
  const nav = useNavigate();
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [description, setDescription] = useState("");
  const [images, setImages] = useState([]);
  const [variants, setVariants] = useState([
    { size: "", color: "", stock: "" },
  ]);
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function onPhotos(e) {
    const files = [...e.target.files].slice(0, MAX_PHOTOS - images.length);
    e.target.value = "";
    if (files.length === 0) return;
    setError("");
    setUploading(true);
    try {
      const urls = [];
      for (const file of files) urls.push(await uploadImage(file));
      setImages((prev) => [...prev, ...urls]);
    } catch (err) {
      setError(
        err instanceof TypeError
          ? "Upload failed. Check your internet and try again."
          : err.message,
      );
    } finally {
      setUploading(false);
    }
  }

  const setVariant = (i, key, value) =>
    setVariants((rows) =>
      rows.map((r, idx) => (idx === i ? { ...r, [key]: value } : r)),
    );

  async function submit(e) {
    e.preventDefault();
    setError("");

    const clean = variants.map((v) => ({
      size: v.size.trim(),
      color: v.color.trim(),
      stock: Number(v.stock),
    }));
    if (
      clean.some(
        (v) => !v.size || !v.color || !Number.isInteger(v.stock) || v.stock < 0,
      )
    ) {
      return setError(
        "Fill in size, color and stock for every row. Stock must be 0 or more.",
      );
    }
    const keys = clean.map((v) => `${v.size}|${v.color}`.toLowerCase());
    if (new Set(keys).size !== keys.length) {
      return setError(
        "Two rows have the same size and color. Combine them into one row.",
      );
    }
    if (!(Number(price) > 0)) return setError("Enter the price in naira.");

    setBusy(true);
    try {
      const res = await authFetch("/api/products", {
        method: "POST",
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim() || undefined,
          price: Number(price),
          images,
          variants: clean,
        }),
      });
      const data = await res.json();
      if (!res.ok)
        throw new Error(data.message || "Could not save the product");
      nav("/seller", { replace: true });
    } catch (err) {
      setError(
        err instanceof TypeError
          ? "Can't reach the server. Try again."
          : err.message,
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <SellerLayout title="Add a product" backTo="/seller">
      <form onSubmit={submit} className="space-y-6">
        {/* Photos */}
        <section>
          <p className="mb-2 text-sm text-ivory/70">
            Photos (the first one is the cover)
          </p>
          <div className="grid grid-cols-3 gap-3">
            {images.map((url, i) => (
              <div
                key={url}
                className="relative aspect-[4/5] overflow-hidden rounded-xl"
              >
                <img src={url} alt="" className="h-full w-full object-cover" />
                {i === 0 && (
                  <span className="absolute left-1.5 top-1.5 rounded-full bg-night/80 px-2 py-0.5 text-xs">
                    Cover
                  </span>
                )}
                <button
                  type="button"
                  aria-label="Remove photo"
                  onClick={() =>
                    setImages((prev) => prev.filter((u) => u !== url))
                  }
                  className="absolute right-1.5 top-1.5 h-7 w-7 rounded-full bg-night/80 text-lg leading-none"
                >
                  ×
                </button>
              </div>
            ))}
            {images.length < MAX_PHOTOS && (
              <label className="flex aspect-[4/5] cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-white/25 bg-night/40 text-center text-sm text-ivory/70">
                <span className="text-3xl leading-none text-gold">+</span>
                <span className="mt-1 px-2">
                  {uploading ? "Uploading..." : "Add photo"}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  hidden
                  disabled={uploading}
                  onChange={onPhotos}
                />
              </label>
            )}
          </div>
        </section>

        <input
          className={field}
          placeholder="Name, for example Red Ankara Gown"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
        <input
          className={field}
          type="number"
          inputMode="numeric"
          min="1"
          placeholder="Price in naira"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          required
        />
        <textarea
          className={field}
          rows={3}
          placeholder="Description (optional)"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />

        {/* Sizes and colors */}
        <section>
          <p className="mb-2 text-sm text-ivory/70">
            Sizes, colors and how many you have
          </p>
          <div className="space-y-2">
            {variants.map((v, i) => (
              <div key={i} className="grid grid-cols-[1fr_1fr_5rem_auto] gap-2">
                <input
                  className={field}
                  placeholder="Size"
                  value={v.size}
                  onChange={(e) => setVariant(i, "size", e.target.value)}
                />
                <input
                  className={field}
                  placeholder="Color"
                  value={v.color}
                  onChange={(e) => setVariant(i, "color", e.target.value)}
                />
                <input
                  className={field}
                  type="number"
                  inputMode="numeric"
                  min="0"
                  placeholder="Qty"
                  value={v.stock}
                  onChange={(e) => setVariant(i, "stock", e.target.value)}
                />
                <button
                  type="button"
                  aria-label="Remove row"
                  disabled={variants.length === 1}
                  onClick={() =>
                    setVariants((rows) => rows.filter((_, idx) => idx !== i))
                  }
                  className="w-10 rounded-xl border border-white/15 text-lg disabled:opacity-30"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() =>
              setVariants((rows) => [
                ...rows,
                { size: "", color: rows.at(-1)?.color || "", stock: "" },
              ])
            }
            className="mt-3 rounded-full border border-white/15 px-4 py-2 text-sm"
          >
            Add another size or color
          </button>
        </section>

        {error && (
          <p className="rounded-xl bg-night/60 p-3 text-sm text-rose">
            {error}
          </p>
        )}

        <button
          disabled={busy || uploading}
          className="foil w-full rounded-full py-3.5 font-semibold text-night disabled:opacity-50"
        >
          {busy
            ? "Saving..."
            : uploading
              ? "Wait for the photo to finish"
              : "Save product"}
        </button>
      </form>
    </SellerLayout>
  );
}
