import { useCallback, useEffect, useMemo, useState } from "react";
import { API } from "../lib/api";
import { CustomerContext } from "../lib/customerContext";

const KEY = "hs-customer-token";
const readToken = () => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
};

// Who is signed in on this phone. Guests simply have no customer.
export default function CustomerProvider({ children }) {
  const [token, setTokenState] = useState(readToken);
  const [customer, setCustomer] = useState(null);
  const [ready, setReady] = useState(() => !readToken());

  const saveToken = useCallback((t) => {
    try {
      if (t) localStorage.setItem(KEY, t);
      else localStorage.removeItem(KEY);
    } catch {
      /* private browsing: they will sign in again next visit */
    }
    setTokenState(t);
  }, []);

  // On opening the site, check the saved login is still good
  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    fetch(`${API}/api/customers/me`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((c) => {
        if (cancelled) return;
        setCustomer(c);
        setReady(true);
      })
      .catch((status) => {
        if (cancelled) return;
        if (status === 401 || status === 404) saveToken(null);
        setReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, [token, saveToken]);

  const call = useCallback(
    async (path, body) => {
      try {
        const res = await fetch(`${API}/api/customers/${path}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok)
          throw new Error(
            data.message || "Something went wrong. Please try again.",
          );
        saveToken(data.token);
        setCustomer(data.customer);
        return data.customer;
      } catch (err) {
        throw err instanceof TypeError
          ? new Error("No connection. Check your internet and try again.")
          : err;
      }
    },
    [saveToken],
  );

  const login = useCallback((body) => call("login", body), [call]);
  const register = useCallback((body) => call("register", body), [call]);
  const logout = useCallback(() => {
    saveToken(null);
    setCustomer(null);
  }, [saveToken]);

  // Like fetch, but sends the customer's login with it
  const cfetch = useCallback(
    (path, options = {}) =>
      fetch(`${API}${path}`, {
        ...options,
        headers: {
          ...(options.body ? { "Content-Type": "application/json" } : {}),
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...options.headers,
        },
      }),
    [token],
  );

  const value = useMemo(
    () => ({ customer, ready, login, register, logout, cfetch, token }),
    [customer, ready, login, register, logout, cfetch, token],
  );
  return (
    <CustomerContext.Provider value={value}>
      {children}
    </CustomerContext.Provider>
  );
}
