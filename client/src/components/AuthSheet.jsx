import { useState } from "react";
import { useCustomer } from "../lib/customerContext";
import { BRAND, waLink } from "../lib/brand";

const field =
  "w-full rounded-xl border border-cocoa/15 bg-paper/80 px-4 py-3 text-cocoa outline-none placeholder:text-cocoa/40 focus:border-tan";

// Create an account or log in. Used at checkout and on the account page.
export default function AuthSheet({ onDone, onGuest, intro }) {
  const { login, register } = useCustomer();
  const [tab, setTab] = useState("register");
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const c =
        tab === "register"
          ? await register({
              name: form.name,
              email: form.email,
              phone: form.phone,
              password: form.password,
            })
          : await login({ email: form.email, password: form.password });
      onDone?.(c);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const tabBtn = (id, label) => (
    <button
      type="button"
      onClick={() => {
        setTab(id);
        setError("");
      }}
      className={`flex-1 rounded-full py-2.5 text-sm font-medium transition ${
        tab === id ? "foil text-cream" : "border border-cocoa/25"
      }`}
    >
      {label}
    </button>
  );

  return (
    <form onSubmit={submit}>
      {intro && <p className="text-sm text-cocoa/70">{intro}</p>}
      <div className="mt-4 flex gap-2">
        {tabBtn("register", "Create account")}
        {tabBtn("login", "Log in")}
      </div>

      <div className="mt-4 space-y-3">
        {tab === "register" && (
          <>
            <input
              className={field}
              placeholder="Full name"
              autoComplete="name"
              value={form.name}
              onChange={set("name")}
            />
            <input
              className={field}
              placeholder="Phone number (optional)"
              inputMode="tel"
              autoComplete="tel"
              value={form.phone}
              onChange={set("phone")}
            />
          </>
        )}
        <input
          className={field}
          placeholder="Email"
          type="email"
          autoComplete="email"
          value={form.email}
          onChange={set("email")}
        />
        <input
          className={field}
          placeholder={
            tab === "register"
              ? "Choose a password (8+ characters)"
              : "Password"
          }
          type="password"
          autoComplete={
            tab === "register" ? "new-password" : "current-password"
          }
          value={form.password}
          onChange={set("password")}
        />
      </div>

      {error && (
        <p className="mt-3 rounded-xl bg-cocoa/5 p-3 text-sm text-rose">
          {error}
        </p>
      )}

      <button
        disabled={busy}
        className="foil mt-4 w-full rounded-full py-3.5 font-semibold text-cream disabled:opacity-50"
      >
        {busy
          ? "One moment..."
          : tab === "register"
            ? "Create account"
            : "Log in"}
      </button>

      {tab === "register" && (
        <p className="mt-3 text-center text-xs text-cocoa/60">
          Track your orders and check out faster next time.
        </p>
      )}
      {tab === "login" && (
        <p className="mt-3 text-center text-xs text-cocoa/60">
          Forgot your password?{" "}
          <a
            className="underline"
            target="_blank"
            rel="noreferrer"
            href={waLink(
              `Hello ${BRAND}, I forgot my password. My email is ${form.email || "(my email)"}.`,
            )}
          >
            Message us on WhatsApp
          </a>{" "}
          and we will reset it.
        </p>
      )}

      {onGuest && (
        <button
          type="button"
          onClick={onGuest}
          className="mt-4 w-full text-center text-sm underline underline-offset-4"
        >
          Continue as guest
        </button>
      )}
    </form>
  );
}
