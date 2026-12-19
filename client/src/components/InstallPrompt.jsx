import { useEffect, useState, useSyncExternalStore } from "react";
import { motion } from "motion/react";
import {
  canInstall,
  isIos,
  isStandalone,
  promptInstall,
  subscribe,
} from "../lib/install";
import { BRAND } from "../lib/brand";

const KEY = "hs-install-snooze";
const SNOOZE_DAYS = 3; // after "Not now" we stay quiet for a few days
const DELAY_MS = 5000; // show after 5 seconds

const snoozed = () => {
  try {
    const t = Number(localStorage.getItem(KEY));
    return t > 0 && Date.now() - t < SNOOZE_DAYS * 86400000;
  } catch {
    return false;
  }
};
const snooze = () => {
  try {
    localStorage.setItem(KEY, String(Date.now()));
  } catch {
    /* private browsing: just skip remembering */
  }
};
const isAndroid = () => /android/i.test(navigator.userAgent);

export default function InstallPrompt() {
  const installable = useSyncExternalStore(subscribe, canInstall, () => false);
  const [ready, setReady] = useState(false);
  const [closed, setClosed] = useState(false);

  // Wait a few seconds after the page opens, unless it is already installed or snoozed
  useEffect(() => {
    const timer = setTimeout(() => {
      if (!isStandalone() && !snoozed()) setReady(true);
    }, DELAY_MS);
    return () => clearTimeout(timer);
  }, []);

  // One tap installs. Where the phone has no install button we show the steps instead.
  const ios = isIos();
  const manual = !installable && (ios || isAndroid());
  const open = ready && !closed && (installable || manual);

  function notNow() {
    snooze();
    setClosed(true);
  }

  async function install() {
    const outcome = await promptInstall();
    if (outcome !== "accepted") snooze();
    setClosed(true);
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") notNow();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-cocoa/60 p-6 backdrop-blur-sm"
      onClick={notNow}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="install-title"
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-3xl bg-paper p-7 text-center shadow-2xl shadow-cocoa/40"
      >
        <img
          src="/icon-192.png"
          alt=""
          className="mx-auto h-20 w-20 rounded-2xl shadow-lg shadow-cocoa/20"
        />
        <h2 id="install-title" className="mt-5 font-display text-2xl font-bold">
          Get the {BRAND} app
        </h2>
        <p className="mt-2 text-sm text-cocoa/70">
          Shop faster and keep us one tap away on your home screen. It is free
          and takes a few seconds.
        </p>

        {installable ? (
          <button
            onClick={install}
            className="foil mt-6 w-full rounded-full py-3.5 font-semibold text-cream"
          >
            Install app
          </button>
        ) : (
          <div className="mt-6 rounded-2xl bg-sand/60 p-4 text-left text-sm">
            {ios ? (
              <p>
                Tap the <strong>Share</strong> button in Safari, then choose{" "}
                <strong>&ldquo;Add to Home Screen&rdquo;</strong>.
              </p>
            ) : (
              <p>
                Tap the <strong>⋮ menu</strong> in your browser, then choose{" "}
                <strong>&ldquo;Install app&rdquo;</strong> or{" "}
                <strong>&ldquo;Add to Home screen&rdquo;</strong>.
              </p>
            )}
          </div>
        )}

        <button
          onClick={notNow}
          className="mt-4 text-sm text-cocoa/60 underline underline-offset-4"
        >
          {installable ? "Not now" : "Got it"}
        </button>
      </motion.div>
    </div>
  );
}
