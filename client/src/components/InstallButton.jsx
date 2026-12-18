import { useState, useSyncExternalStore } from "react";
import {
  canInstall,
  isIos,
  isStandalone,
  promptInstall,
  subscribe,
} from "../lib/install";

// Shows only when the phone can install the site as an app, and not once it already is one
export default function InstallButton({ className = "", hintClassName = "" }) {
  const installable = useSyncExternalStore(subscribe, canInstall, () => false);
  const [showHint, setShowHint] = useState(false);

  if (isStandalone()) return null;

  if (installable) {
    return (
      <button onClick={promptInstall} className={className}>
        Install our app
      </button>
    );
  }
  // iPhones have no install button for websites, so we show the steps instead
  if (isIos()) {
    return (
      <div>
        <button onClick={() => setShowHint((s) => !s)} className={className}>
          Install our app
        </button>
        {showHint && (
          <p className={hintClassName}>
            Tap the Share button in Safari, then choose &ldquo;Add to Home
            Screen&rdquo;.
          </p>
        )}
      </div>
    );
  }
  return null;
}
