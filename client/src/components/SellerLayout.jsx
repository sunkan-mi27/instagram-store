import { Link, useNavigate } from "react-router-dom";
import { BRAND } from "../lib/brand";
import { clearToken } from "../lib/api";

export default function SellerLayout({ title, backTo, children }) {
  const nav = useNavigate();

  function logout() {
    clearToken();
    nav("/seller/login", { replace: true });
  }

  return (
    <main className="mx-auto min-h-screen max-w-lg px-4 pb-16 pt-6">
      <header className="mb-6 flex items-center justify-between">
        {backTo ? (
          <Link
            to={backTo}
            className="rounded-full border border-white/15 px-4 py-2 text-sm text-ivory/80"
          >
            Back
          </Link>
        ) : (
          <p className="foil foil-text font-display text-2xl font-bold">
            {BRAND}
          </p>
        )}
        <div className="flex items-center gap-4">
          <Link
            to="/seller/orders"
            className="text-sm text-gold underline-offset-4 hover:underline"
          >
            Orders
          </Link>
          <button
            onClick={logout}
            className="text-sm text-ivory/60 underline-offset-4 hover:underline"
          >
            Log out
          </button>
        </div>
      </header>
      <h1 className="font-display text-3xl font-bold">{title}</h1>
      <div className="mt-6">{children}</div>
    </main>
  );
}
