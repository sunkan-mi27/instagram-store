import { useEffect, useState } from "react";
import { authFetch } from "../lib/api";
import { uploadImage } from "../lib/upload";
import SellerLayout from "../components/SellerLayout";

const input =
  "w-full rounded-xl border border-cocoa/15 bg-paper px-3 py-2 outline-none focus:border-tan";
const empty = { title: "", subtitle: "", buttonText: "", link: "", image: "" };

export default function Banners() {
  const [list, setList] = useState(null);
  const [form, setForm] = useState(empty);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    authFetch("/api/banners/all")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setList)
      .catch(() => setMsg("Could not load your banners."));
  }, []);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function onPhoto(e) {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    setMsg("");
    setUploading(true);
    try {
      setForm((f) => ({ ...f, image: "" }));
      const url = await uploadImage(file);
      setForm((f) => ({ ...f, image: url }));
    } catch (err) {
      setMsg(
        err instanceof TypeError
          ? "Upload failed. Check your internet and try again."
          : err.message,
      );
    } finally {
      setUploading(false);
    }
  }

  async function create() {
    setMsg("");
    setBusy(true);
    try {
      const res = await authFetch("/api/banners", {
        method: "POST",
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok)
        throw new Error(data.message || "Could not save the banner.");
      setList((l) => [data, ...l]);
      setForm(empty);
    } catch (e) {
      setMsg(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function toggle(b) {
    const res = await authFetch(`/api/banners/${b.id}`, {
      method: "PATCH",
      body: JSON.stringify({ isActive: !b.isActive }),
    });
    if (res.ok)
      setList((l) =>
        l.map((x) => (x.id === b.id ? { ...x, isActive: !b.isActive } : x)),
      );
  }

  async function remove(b) {
    if (!window.confirm(`Delete the banner "${b.title}"?`)) return;
    const res = await authFetch(`/api/banners/${b.id}`, { method: "DELETE" });
    if (res.ok) setList((l) => l.filter((x) => x.id !== b.id));
  }

  return (
    <SellerLayout title="Banners" backTo="/seller">
      <p className="mb-4 text-sm text-cocoa/70">
        Banners appear on your home page. The newest live ones show first, up to
        6.
      </p>
      <section className="rounded-2xl border border-cocoa/10 bg-paper/80 p-5">
        <h2 className="font-display text-xl font-bold">New banner</h2>
        <div className="mt-3 space-y-3">
          <input
            className={input}
            placeholder="Title, for example New arrivals are here"
            value={form.title}
            onChange={set("title")}
          />
          <input
            className={input}
            placeholder="Short line under it (optional)"
            value={form.subtitle}
            onChange={set("subtitle")}
          />
          <div className="grid grid-cols-2 gap-3">
            <input
              className={input}
              placeholder="Button, for example Shop now"
              value={form.buttonText}
              onChange={set("buttonText")}
            />
            <input
              className={input}
              placeholder="Where it goes, for example /shop"
              value={form.link}
              onChange={set("link")}
            />
          </div>
          <p className="text-xs text-cocoa/60">
            The link can be /shop, a product like /p/your-product, or a full
            https:// address.
          </p>
          <div className="flex items-center gap-4">
            {form.image && (
              <img
                src={form.image}
                alt=""
                className="h-20 w-32 rounded-xl object-cover"
              />
            )}
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-cocoa/25 px-4 py-3 text-sm text-cocoa/70">
              <span className="text-xl leading-none text-tan">+</span>
              {uploading
                ? "Uploading..."
                : form.image
                  ? "Change photo"
                  : "Add a photo (optional)"}
              <input
                type="file"
                accept="image/*"
                hidden
                disabled={uploading}
                onChange={onPhoto}
              />
            </label>
          </div>
        </div>
        <button
          onClick={create}
          disabled={busy || uploading}
          className="foil mt-4 rounded-full px-6 py-3 text-sm font-semibold text-cream disabled:opacity-50"
        >
          {busy ? "Saving..." : "Add banner"}
        </button>
        {msg && <p className="mt-3 text-sm text-rose">{msg}</p>}
      </section>

      {!list && !msg && <p className="mt-6 text-cocoa/60">Loading...</p>}
      {list && list.length === 0 && (
        <p className="mt-6 text-cocoa/60">No banners yet.</p>
      )}
      <ul className="mt-6 space-y-3">
        {list?.map((b) => (
          <li
            key={b.id}
            className={`flex gap-4 rounded-2xl bg-paper/80 p-3 ${b.isActive ? "" : "opacity-60"}`}
          >
            {b.image ? (
              <img
                src={b.image}
                alt=""
                className="h-20 w-32 shrink-0 rounded-xl object-cover"
              />
            ) : (
              <div className="grid h-20 w-32 shrink-0 place-items-center rounded-xl bg-cocoa text-xs text-cream">
                No photo
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate font-display text-lg font-bold">
                {b.title}
              </p>
              {b.subtitle && (
                <p className="truncate text-sm text-cocoa/70">{b.subtitle}</p>
              )}
              <div className="mt-2 flex gap-2">
                <button
                  onClick={() => toggle(b)}
                  className="rounded-full border border-cocoa/15 px-3 py-1 text-sm"
                >
                  {b.isActive ? "Hide" : "Show"}
                </button>
                <button
                  onClick={() => remove(b)}
                  className="rounded-full border border-rose/40 px-3 py-1 text-sm text-rose"
                >
                  Delete
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </SellerLayout>
  );
}
