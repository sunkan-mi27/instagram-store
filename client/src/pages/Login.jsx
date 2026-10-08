import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { API, setToken } from "../lib/api";
import { BRAND } from "../lib/brand";

const field =
  "w-full rounded-xl border border-white/15 bg-night/60 px-4 py-3 text-ivory placeholder:text-ivory/40 outline-none focus:border-gold";

export default function Login() {
  const nav = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`${API}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Could not sign in");
      setToken(data.token);
      nav("/seller", { replace: true });
    } catch (err) {
      setError(
        err instanceof TypeError
          ? "Can't reach the server. Check your internet and try again."
          : err.message,
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-6">
      <p className="foil foil-text font-display text-center text-5xl font-bold">
        {BRAND}
      </p>
      <p className="mt-2 text-center text-ivory/70">Seller sign in</p>

      <form
        onSubmit={submit}
        className="mt-10 space-y-4 rounded-[2rem] bg-night/60 p-6"
      >
        <input
          className={field}
          type="email"
          placeholder="Email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <input
          className={field}
          type="password"
          placeholder="Password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        {error && <p className="text-sm text-rose">{error}</p>}
        <button
          disabled={busy}
          className="foil w-full rounded-full py-3.5 font-semibold text-night disabled:opacity-50"
        >
          {busy ? "Signing in..." : "Sign in"}
        </button>
      </form>
    </main>
  );
}
