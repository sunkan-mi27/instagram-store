import { useState } from "react";
import { CATEGORIES } from "../lib/categories";
import { uploadVideo } from "../lib/upload";
import { videoPoster } from "../lib/video";
import { uploadImage } from "../lib/upload";

const field =
  "w-full rounded-xl border border-cocoa/15 bg-paper/80 px-4 py-3 text-cocoa placeholder:text-cocoa/40 outline-none focus:border-tan";
const MAX_PHOTOS = 5;

// Used by both "Add a product" and "Edit product".
// `initial` is the saved product when editing. `onSubmit` receives the cleaned-up data.
export default function ProductForm({ initial, submitLabel, onSubmit }) {
  const [name, setName] = useState(initial?.name ?? "");
  const [price, setPrice] = useState(
    initial?.price ? String(initial.price) : "",
  );
  const [description, setDescription] = useState(initial?.description ?? "");
  const [category, setCategory] = useState(initial?.category ?? "");
  const [video, setVideo] = useState(initial?.video ?? "");
  const [videoBusy, setVideoBusy] = useState(false);
  const [images, setImages] = useState(initial?.images ?? []);
  // One photo per color. Keys are lowercase color names.
  const [colorImages, setColorImages] = useState(initial?.colorImages ?? {});
  const [colorUploading, setColorUploading] = useState(null);
  const [variants, setVariants] = useState(
    initial?.variants?.map((v) => ({
      id: v.id,
      size: v.size,
      color: v.color,
      stock: String(v.stock),
    })) ?? [{ size: "", color: "", stock: "" }],
  );
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const hasSavedRows = variants.some((v) => v.id);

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

  // Unique colors typed in the rows below, so each one can get its own photo
  const colorList = [
    ...new Map(
      variants.map((v) => [v.color.trim().toLowerCase(), v.color.trim()]),
    ).entries(),
  ].filter(([key]) => key);

  async function onColorPhoto(key, e) {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    setError("");
    setColorUploading(key);
    try {
      const url = await uploadImage(file);
      setColorImages((prev) => ({ ...prev, [key]: url }));
    } catch (err) {
      setError(
        err instanceof TypeError
          ? "Upload failed. Check your internet and try again."
          : err.message,
      );
    } finally {
      setColorUploading(null);
    }
  }

  async function onVideo(e) {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    setError("");
    setVideoBusy(true);
    try {
      setVideo(await uploadVideo(file));
    } catch (err) {
      setError(
        err instanceof TypeError
          ? "Upload failed. Check your internet and try again."
          : err.message,
      );
    } finally {
      setVideoBusy(false);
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
      ...(v.id ? { id: v.id } : {}),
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
    if (!(Number(price) >= 100))
      return setError("Enter the price in naira (at least 100).");

    // Only keep photos for colors that still exist in the rows
    const keepColors = Object.fromEntries(
      Object.entries(colorImages).filter(([key]) =>
        colorList.some(([k]) => k === key),
      ),
    );

    setBusy(true);
    try {
      await onSubmit({
        name: name.trim(),
        description: description.trim(),
        category,
        video,
        price: Number(price),
        images,
        colorImages: keepColors,
        variants: clean,
      });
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
    <form onSubmit={submit} className="space-y-6">
      {/* Photos */}
      <section>
        <p className="mb-2 text-sm text-cocoa/70">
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
                <span className="absolute left-1.5 top-1.5 rounded-full bg-paper/90 px-2 py-0.5 text-xs">
                  Cover
                </span>
              )}
              <button
                type="button"
                aria-label="Remove photo"
                onClick={() =>
                  setImages((prev) => prev.filter((u) => u !== url))
                }
                className="absolute right-1.5 top-1.5 h-7 w-7 rounded-full bg-paper/90 text-lg leading-none"
              >
                ×
              </button>
            </div>
          ))}
          {images.length < MAX_PHOTOS && (
            <label className="flex aspect-[4/5] cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-cocoa/25 bg-paper/60 text-center text-sm text-cocoa/70">
              <span className="text-3xl leading-none text-tan">+</span>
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

      {/* Video */}
      <section>
        <p className="mb-2 text-sm text-cocoa/70">
          Product video (optional, up to 30 seconds)
        </p>
        {video ? (
          <div className="flex items-center gap-4">
            <img
              src={videoPoster(video)}
              alt=""
              className="h-28 w-20 rounded-xl object-cover"
            />
            <div className="text-sm">
              <p>Video added</p>
              <button
                type="button"
                onClick={() => setVideo("")}
                className="mt-1 text-cocoa/70 underline"
              >
                Remove
              </button>
            </div>
          </div>
        ) : (
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-cocoa/25 bg-paper/60 px-4 py-3 text-sm text-cocoa/70">
            <span className="text-xl leading-none text-tan">+</span>
            {videoBusy ? "Uploading video..." : "Add video"}
            <input
              type="file"
              accept="video/*"
              hidden
              disabled={videoBusy}
              onChange={onVideo}
            />
          </label>
        )}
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
        min="100"
        placeholder="Price in naira"
        value={price}
        onChange={(e) => setPrice(e.target.value)}
        required
      />
      <select
        className={field}
        value={category}
        onChange={(e) => setCategory(e.target.value)}
      >
        <option value="">Collection (optional)</option>
        {CATEGORIES.map((c) => (
          <option key={c} value={c}>
            {c}
          </option>
        ))}
      </select>
      <textarea
        className={field}
        rows={3}
        placeholder="Description (optional)"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
      />

      {/* Sizes and colors */}
      <section>
        <p className="mb-2 text-sm text-cocoa/70">
          Sizes, colors and how many you have
        </p>
        <div className="space-y-2">
          {variants.map((v, i) => (
            <div
              key={v.id ?? `new-${i}`}
              className="grid grid-cols-[1fr_1fr_5rem_auto] gap-2"
            >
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
                disabled={variants.length === 1 || !!v.id}
                onClick={() =>
                  setVariants((rows) => rows.filter((_, idx) => idx !== i))
                }
                className="w-10 rounded-xl border border-cocoa/15 text-lg disabled:opacity-30"
              >
                ×
              </button>
            </div>
          ))}
        </div>
        {hasSavedRows && (
          <p className="mt-2 text-sm text-cocoa/60">
            Saved rows can't be removed. Set the quantity to 0 and the item
            shows as sold out.
          </p>
        )}
        <button
          type="button"
          onClick={() =>
            setVariants((rows) => [
              ...rows,
              { size: "", color: rows.at(-1)?.color || "", stock: "" },
            ])
          }
          className="mt-3 rounded-full border border-cocoa/15 px-4 py-2 text-sm"
        >
          Add another size or color
        </button>
      </section>

      {/* One photo per color: this is what the customer sees when they pick that color */}
      {colorList.length > 0 && (
        <section>
          <p className="mb-2 text-sm text-cocoa/70">
            Photo for each color (optional). Customers see it when they pick
            that color.
          </p>
          <div className="grid grid-cols-3 gap-3">
            {colorList.map(([key, label]) => (
              <div key={key}>
                <label className="relative block aspect-[4/5] cursor-pointer overflow-hidden rounded-xl border border-dashed border-cocoa/25 bg-paper/60">
                  {colorImages[key] ? (
                    <img
                      src={colorImages[key]}
                      alt={label}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="flex h-full items-center justify-center text-3xl text-tan">
                      +
                    </span>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    hidden
                    disabled={!!colorUploading}
                    onChange={(e) => onColorPhoto(key, e)}
                  />
                </label>
                <p className="mt-1 truncate text-center text-xs text-cocoa/70">
                  {colorUploading === key ? "Uploading..." : label}
                </p>
                {colorImages[key] && (
                  <button
                    type="button"
                    onClick={() =>
                      setColorImages((prev) =>
                        Object.fromEntries(
                          Object.entries(prev).filter(([k]) => k !== key),
                        ),
                      )
                    }
                    className="mx-auto block text-xs text-cocoa/50 underline"
                  >
                    Remove
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {error && (
        <p className="rounded-xl bg-paper/80 p-3 text-sm text-rose">{error}</p>
      )}

      <button
        disabled={busy || uploading || videoBusy || !!colorUploading}
        className="foil w-full rounded-full py-3.5 font-semibold text-cream disabled:opacity-50"
      >
        {busy
          ? "Saving..."
          : uploading
            ? "Wait for the photo to finish"
            : submitLabel}
      </button>
    </form>
  );
}
