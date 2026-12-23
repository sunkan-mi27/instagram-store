import { useEffect, useState } from "react";
import { authFetch } from "../lib/api";
import { BRAND } from "../lib/brand";
import SellerLayout from "../components/SellerLayout";

// 0803... becomes 234803... for a WhatsApp link
const waNumber = (p) => {
  const d = p.replace(/\D/g, "");
  return d.startsWith("0") ? `234${d.slice(1)}` : d;
};

export default function Customers() {
  const [list, setList] = useState(null);
  const [error, setError] = useState("");
  const [temp, setTemp] = useState(null); // { customer, password }

  useEffect(() => {
    authFetch("/api/customers/admin/list")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setList)
      .catch(() => setError("Could not load customers."));
  }, []);

  async function reset(c) {
    if (
      !window.confirm(
        `Make a new temporary password for ${c.name}? Their old password stops working.`,
      )
    )
      return;
    setError("");
    const res = await authFetch(`/api/customers/admin/${c.id}/reset`, {
      method: "POST",
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) setTemp({ customer: c, password: data.password });
    else setError(data.message || "Could not reset it.");
  }

  return (
    <SellerLayout title="Customers" backTo="/seller">
      {error && (
        <p className="mb-4 rounded-2xl bg-paper/80 p-4 text-rose">{error}</p>
      )}

      {temp && (
        <div className="mb-4 rounded-2xl bg-sand/70 p-4 text-sm">
          <p>
            Temporary password for <strong>{temp.customer.name}</strong>:
          </p>
          <p className="mt-1 font-mono text-lg font-bold">{temp.password}</p>
          <p className="mt-1 text-xs text-cocoa/60">
            Send it to them. They should log in and change it on their account
            page. This is shown once.
          </p>
          {temp.customer.phone && (
            <a
              className="mt-2 inline-block underline"
              target="_blank"
              rel="noreferrer"
              href={`https://wa.me/${waNumber(temp.customer.phone)}?text=${encodeURIComponent(
                `Hello ${temp.customer.name}, your temporary ${BRAND} password is ${temp.password}. Please log in and change it on your account page.`,
              )}`}
            >
              Send on WhatsApp
            </a>
          )}
        </div>
      )}

      {!list && !error && <p className="text-cocoa/60">Loading...</p>}
      {list && list.length === 0 && (
        <p className="text-cocoa/60">No customer accounts yet.</p>
      )}
      <ul className="space-y-3">
        {list?.map((c) => (
          <li key={c.id} className="rounded-2xl bg-paper/80 p-4">
            <p className="font-medium">{c.name}</p>
            <p className="text-sm text-cocoa/70">{c.email}</p>
            {c.phone && <p className="text-sm text-cocoa/70">{c.phone}</p>}
            <p className="text-xs text-cocoa/50">
              Joined {new Date(c.createdAt).toLocaleDateString()}
            </p>
            <button
              onClick={() => reset(c)}
              className="mt-2 rounded-full border border-cocoa/15 px-3 py-1.5 text-sm"
            >
              Reset password
            </button>
          </li>
        ))}
      </ul>
    </SellerLayout>
  );
}
