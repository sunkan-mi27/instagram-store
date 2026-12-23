import { useEffect, useState } from "react";
import { authFetch } from "../lib/api";
import SellerLayout from "../components/SellerLayout";

const input =
  "w-full rounded-xl border border-cocoa/15 bg-paper px-3 py-2 outline-none focus:border-tan";

export default function Notify() {
  const [count, setCount] = useState(null);
  const [form, setForm] = useState({ title: "", body: "", url: "" });
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    authFetch("/api/customer-push/count")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setCount(d.count))
      .catch(() => {});
  }, []);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function send() {
    if (
      !window.confirm(
        `Send this to ${count ?? "all"} customers now? It cannot be taken back.`,
      )
    )
      return;
    setBusy(true);
    setMsg("");
    try {
      const res = await authFetch("/api/customer-push/broadcast", {
        method: "POST",
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || "Could not send.");
      setMsg(`Sent to ${data.sent} of ${data.total} phones.`);
      setForm({ title: "", body: "", url: "" });
    } catch (e) {
      setMsg(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <SellerLayout title="Send a notification" backTo="/seller">
      <p className="text-sm text-cocoa/70">
        {count === null ? "..." : count}{" "}
        {count === 1 ? "customer has" : "customers have"} turned notifications
        on. Send them news about new pieces or offers. Please do not send too
        often, so people keep them on.
      </p>
      <section className="mt-4 rounded-2xl border border-cocoa/10 bg-paper/80 p-5">
        <div className="space-y-3">
          <input
            className={input}
            maxLength={50}
            placeholder="Title, for example New pieces just landed"
            value={form.title}
            onChange={set("title")}
          />
          <input
            className={input}
            maxLength={120}
            placeholder="Message, for example Shop the new dresses before they sell out"
            value={form.body}
            onChange={set("body")}
          />
          <input
            className={input}
            placeholder="Where it opens, for example /shop (optional)"
            value={form.url}
            onChange={set("url")}
          />
        </div>
        {(form.title || form.body) && (
          <div className="mt-4 rounded-xl bg-sand/60 p-3 text-sm">
            <p className="text-xs text-cocoa/60">Preview</p>
            <p className="font-medium">{form.title || "Title"}</p>
            <p className="text-cocoa/70">{form.body || "Message"}</p>
          </div>
        )}
        <button
          onClick={send}
          disabled={busy || !form.title || !form.body}
          className="foil mt-4 rounded-full px-6 py-3 text-sm font-semibold text-cream disabled:opacity-50"
        >
          {busy ? "Sending..." : "Send to customers"}
        </button>
        {msg && <p className="mt-3 text-sm">{msg}</p>}
      </section>
    </SellerLayout>
  );
}
