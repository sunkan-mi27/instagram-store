import { useEffect, useState } from "react";
import { authFetch } from "../lib/api";
import SellerLayout from "../components/SellerLayout";

const input =
  "w-full rounded-xl border border-cocoa/15 bg-paper px-3 py-2 outline-none focus:border-tan";
const empty = {
  code: "",
  type: "PERCENT",
  value: "",
  minSubtotal: "",
  maxUses: "",
  expiresAt: "",
};

const describe = (d) =>
  d.type === "PERCENT" ? `${d.value}% off` : `₦${d.value.toLocaleString()} off`;

function status(d) {
  if (!d.isActive) return "Off";
  if (d.expiresAt && new Date(d.expiresAt) < new Date()) return "Expired";
  if (d.maxUses != null && d.usedCount >= d.maxUses) return "Used up";
  return "Live";
}

export default function Discounts() {
  const [list, setList] = useState(null);
  const [form, setForm] = useState(empty);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    authFetch("/api/discounts")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setList)
      .catch(() => setMsg("Could not load your codes."));
  }, []);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function create() {
    setMsg("");
    setBusy(true);
    const num = (v) => (v === "" ? null : Number(v));
    try {
      const res = await authFetch("/api/discounts", {
        method: "POST",
        body: JSON.stringify({
          code: form.code,
          type: form.type,
          value: Number(form.value),
          minSubtotal: Number(form.minSubtotal || 0),
          maxUses: num(form.maxUses),
          expiresAt: form.expiresAt || null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok)
        throw new Error(data.message || "Could not create the code.");
      setList((l) => [data, ...l]);
      setForm(empty);
    } catch (e) {
      setMsg(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function toggle(d) {
    const res = await authFetch(`/api/discounts/${d.id}`, {
      method: "PATCH",
      body: JSON.stringify({ isActive: !d.isActive }),
    });
    if (res.ok)
      setList((l) =>
        l.map((x) => (x.id === d.id ? { ...x, isActive: !d.isActive } : x)),
      );
  }

  async function remove(d) {
    if (!window.confirm(`Delete the code ${d.code}?`)) return;
    const res = await authFetch(`/api/discounts/${d.id}`, { method: "DELETE" });
    if (res.ok) setList((l) => l.filter((x) => x.id !== d.id));
  }

  return (
    <SellerLayout title="Discount codes" backTo="/seller">
      <section className="rounded-2xl border border-cocoa/10 bg-paper/80 p-5">
        <h2 className="font-display text-xl font-bold">New code</h2>
        <div className="mt-3 space-y-3">
          <input
            className={input}
            placeholder="Code, for example WELCOME10"
            value={form.code}
            onChange={set("code")}
          />
          <div className="grid grid-cols-2 gap-3">
            <select className={input} value={form.type} onChange={set("type")}>
              <option value="PERCENT">Percent off</option>
              <option value="FIXED">Naira off</option>
            </select>
            <input
              className={input}
              inputMode="numeric"
              placeholder={
                form.type === "PERCENT" ? "Percent (1-90)" : "Amount (₦)"
              }
              value={form.value}
              onChange={set("value")}
            />
          </div>
          <input
            className={input}
            inputMode="numeric"
            placeholder="Minimum order in ₦ (optional)"
            value={form.minSubtotal}
            onChange={set("minSubtotal")}
          />
          <input
            className={input}
            inputMode="numeric"
            placeholder="Maximum uses (optional)"
            value={form.maxUses}
            onChange={set("maxUses")}
          />
          <label className="block text-sm text-cocoa/70">
            Last day it works (optional)
            <input
              type="date"
              className={`${input} mt-1`}
              value={form.expiresAt}
              onChange={set("expiresAt")}
            />
          </label>
        </div>
        <button
          onClick={create}
          disabled={busy}
          className="foil mt-4 rounded-full px-6 py-3 text-sm font-semibold text-cream disabled:opacity-50"
        >
          {busy ? "Saving..." : "Create code"}
        </button>
        {msg && <p className="mt-3 text-sm text-rose">{msg}</p>}
      </section>

      {!list && !msg && <p className="mt-6 text-cocoa/60">Loading...</p>}
      {list && list.length === 0 && (
        <p className="mt-6 text-cocoa/60">No codes yet.</p>
      )}
      <ul className="mt-6 space-y-3">
        {list?.map((d) => (
          <li key={d.id} className="rounded-2xl bg-paper/80 p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-display text-lg font-bold tracking-wide">
                  {d.code}
                </p>
                <p className="text-sm text-cocoa/70">
                  {describe(d)}
                  {d.minSubtotal > 0 &&
                    ` · orders from ₦${d.minSubtotal.toLocaleString()}`}
                </p>
                <p className="text-xs text-cocoa/60">
                  Used {d.usedCount}
                  {d.maxUses != null ? ` of ${d.maxUses}` : ""} times
                  {d.expiresAt &&
                    ` · ends ${new Date(d.expiresAt).toLocaleDateString()}`}
                </p>
              </div>
              <span className="rounded-full border border-tan/40 px-3 py-1 text-xs text-tan">
                {status(d)}
              </span>
            </div>
            <div className="mt-3 flex gap-2">
              <button
                onClick={() => toggle(d)}
                className="rounded-full border border-cocoa/15 px-3 py-1.5 text-sm"
              >
                {d.isActive ? "Turn off" : "Turn on"}
              </button>
              <button
                onClick={() => remove(d)}
                className="rounded-full border border-rose/40 px-3 py-1.5 text-sm text-rose"
              >
                Delete
              </button>
            </div>
          </li>
        ))}
      </ul>
    </SellerLayout>
  );
}
