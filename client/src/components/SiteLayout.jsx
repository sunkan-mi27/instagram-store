import { useEffect, useState } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { API } from "../lib/api";
import {
  BRAND,
  CONTACT_EMAIL,
  INSTAGRAM,
  TAGLINE,
  TIKTOK,
  WHATSAPP_DISPLAY,
  instaLink,
  tiktokLink,
  waLink,
} from "../lib/brand";
import InstallButton from "./InstallButton";
import InstallPrompt from "./InstallPrompt";
import CartDrawer from "./CartDrawer";
import { useCart } from "../lib/cartContext";
import { useCustomer } from "../lib/customerContext";

function BagIcon({ className = "h-6 w-6" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      aria-hidden
    >
      <path d="M5.5 8h13l1 12.5h-15L5.5 8z" strokeLinejoin="round" />
      <path d="M9 8V6.5a3 3 0 0 1 6 0V8" strokeLinecap="round" />
    </svg>
  );
}

function PersonIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-6 w-6"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      aria-hidden
    >
      <circle cx="12" cy="8" r="3.6" />
      <path
        d="M4.5 20c.9-3.6 3.9-5.4 7.5-5.4s6.6 1.8 7.5 5.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

function ChatIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden>
      <path
        d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2z"
        fill="currentColor"
      />
    </svg>
  );
}

export default function SiteLayout() {
  const { pathname } = useLocation();
  // On a product page the Buy bar sits at the bottom, so the chat button moves up
  const onProduct = pathname.startsWith("/p/");
  const onShop = pathname === "/shop"; // there the button says Home, everywhere else it says Shop
  const { count, openCart, drawerOpen } = useCart();
  const { customer } = useCustomer();
  const [bar, setBar] = useState(
    "Effortless outfits, so you have nothing to worry about",
  );

  useEffect(() => {
    fetch(`${API}/api/settings/announcement`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setBar(d.text))
      .catch(() => {});
  }, []);

  return (
    <div className="flex min-h-screen flex-col">
      {bar && (
        <div className="bg-cocoa px-4 py-2 text-center text-xs tracking-wide text-cream">
          {bar}
        </div>
      )}

      <header className="sticky top-0 z-30 border-b border-cocoa/10 bg-cream/85 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3">
          <Link to="/" aria-label={BRAND}>
            <img src="/logo-brown.png" alt={BRAND} className="h-12 w-auto" />
          </Link>
          <nav className="flex items-center gap-4 text-sm sm:gap-5">
            <Link
              to={onShop ? "/" : "/shop"}
              className="font-medium hover:underline underline-offset-4"
            >
              {onShop ? "Home" : "Shop"}
            </Link>
            <a
              href={instaLink}
              target="_blank"
              rel="noreferrer"
              className="hidden hover:underline underline-offset-4 sm:inline"
            >
              Instagram
            </a>
            <a
              href={tiktokLink}
              target="_blank"
              rel="noreferrer"
              className="hidden hover:underline underline-offset-4 sm:inline"
            >
              TikTok
            </a>
            <Link
              to="/account"
              aria-label={customer ? "My account" : "Sign in"}
              className="relative p-1"
            >
              <PersonIcon />
              {customer && (
                <span className="absolute right-0.5 top-0.5 h-2.5 w-2.5 rounded-full bg-tan ring-2 ring-cream" />
              )}
            </Link>
            <button
              onClick={openCart}
              aria-label={`Open your bag, ${count} item${count === 1 ? "" : "s"}`}
              className="relative p-1"
            >
              <BagIcon />
              {count > 0 && (
                <span className="absolute -right-1.5 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-cocoa px-1 text-[11px] font-semibold text-cream">
                  {count}
                </span>
              )}
            </button>
            <a
              href={waLink()}
              target="_blank"
              rel="noreferrer"
              className="foil rounded-full px-4 py-2 font-medium text-cream"
            >
              <span className="sm:hidden">Chat</span>
              <span className="hidden sm:inline">Chat with us</span>
            </a>
          </nav>
        </div>
      </header>

      <div className="flex-1">
        <Outlet />
      </div>

      <footer className="mt-24 overflow-hidden bg-cocoa text-cream">
        <div className="mx-auto grid max-w-6xl gap-10 px-6 pt-16 md:grid-cols-3">
          <div>
            <img src="/logo-cream.png" alt={BRAND} className="h-24 w-auto" />
            <p className="mt-4 max-w-xs text-sm text-cream/70">{TAGLINE}</p>
          </div>
          <div className="text-sm">
            <p className="text-xs uppercase tracking-widest text-cream/50">
              Explore
            </p>
            <ul className="mt-4 space-y-2">
              <li>
                <Link to="/" className="hover:underline">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/shop" className="hover:underline">
                  Shop all pieces
                </Link>
              </li>
              <li>
                <Link to="/delivery" className="hover:underline">
                  Delivery
                </Link>
              </li>
              <li>
                <Link to="/returns" className="hover:underline">
                  Returns
                </Link>
              </li>
              <li>
                <Link to="/privacy" className="hover:underline">
                  Privacy
                </Link>
              </li>
              <li>
                <Link to="/terms" className="hover:underline">
                  Terms
                </Link>
              </li>
              <li>
                <InstallButton
                  className="underline underline-offset-4 hover:no-underline"
                  hintClassName="mt-2 max-w-[14rem] text-xs text-cream/60"
                />
              </li>
            </ul>
          </div>
          <div className="text-sm">
            <p className="text-xs uppercase tracking-widest text-cream/50">
              Contact
            </p>
            <ul className="mt-4 space-y-2">
              <li>
                <a
                  href={waLink()}
                  target="_blank"
                  rel="noreferrer"
                  className="hover:underline"
                >
                  WhatsApp {WHATSAPP_DISPLAY}
                </a>
              </li>
              <li>
                <a
                  href={instaLink}
                  target="_blank"
                  rel="noreferrer"
                  className="hover:underline"
                >
                  Instagram @{INSTAGRAM}
                </a>
              </li>
              <li>
                <a
                  href={tiktokLink}
                  target="_blank"
                  rel="noreferrer"
                  className="hover:underline"
                >
                  TikTok @{TIKTOK}
                </a>
              </li>
              <li>
                <a href={`mailto:${CONTACT_EMAIL}`} className="hover:underline">
                  {CONTACT_EMAIL}
                </a>
              </li>
            </ul>
          </div>
        </div>

        <p
          aria-hidden
          className="mt-12 select-none whitespace-nowrap text-center font-display font-bold leading-[0.8] tracking-tight text-cream/90"
          style={{ fontSize: "clamp(2.2rem, 10.2vw, 11rem)" }}
        >
          HERSSENTIALS
        </p>

        <div className="mx-auto mt-6 flex max-w-6xl items-center justify-between border-t border-cream/15 px-6 py-5 text-xs text-cream/50">
          <span>
            © {new Date().getFullYear()} {BRAND}
          </span>
          <Link to="/seller/login" className="hover:text-cream">
            Seller login
          </Link>
        </div>
      </footer>

      <a
        href={waLink()}
        target="_blank"
        rel="noreferrer"
        aria-label="Chat with us on WhatsApp"
        className={`fixed right-4 z-40 flex items-center gap-2 rounded-full bg-cocoa px-4 py-3 text-sm font-medium text-cream shadow-xl shadow-cocoa/30 transition hover:scale-105 ${
          onProduct ? "bottom-24" : "bottom-5"
        }`}
      >
        <ChatIcon />
        <span className="hidden sm:inline">WhatsApp</span>
      </a>

      {count > 0 && !drawerOpen && !pathname.startsWith("/order") && (
        <button
          onClick={openCart}
          aria-label={`Open your bag, ${count} item${count === 1 ? "" : "s"}`}
          className={`fixed right-4 z-40 grid h-14 w-14 place-items-center rounded-full bg-tan text-cream shadow-xl shadow-cocoa/30 transition hover:scale-105 ${
            onProduct ? "bottom-40" : "bottom-24"
          }`}
        >
          <BagIcon className="h-7 w-7" />
          <span className="absolute -right-1 -top-1 grid h-6 min-w-6 place-items-center rounded-full bg-cocoa px-1 text-xs font-semibold text-cream">
            {count}
          </span>
        </button>
      )}

      <CartDrawer />
      <InstallPrompt />
    </div>
  );
}
