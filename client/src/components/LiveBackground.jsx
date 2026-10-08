import { useState } from "react";

function canPlayVideo() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches)
    return false;
  const c = navigator.connection;
  if (c && (c.saveData || ["slow-2g", "2g"].includes(c.effectiveType)))
    return false;
  return true;
}

const sparkles = Array.from({ length: 16 }, (_, i) => ({
  left: `${(i * 37 + 11) % 100}%`,
  top: `${(i * 53 + 7) % 100}%`,
  delay: `${(i * 0.7) % 5}s`,
  size: 2 + (i % 3),
}));

export default function LiveBackground({ calm = false }) {
  const [wantVideo] = useState(canPlayVideo);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  return (
    <div aria-hidden className="fixed inset-0 -z-10 overflow-hidden bg-night">
      {/* Silk glow: the fallback, and what shows while the video loads */}
      <div className="silk silk-a" />
      <div className="silk silk-b" />
      <div className="silk silk-c" />
      {sparkles.map((s, i) => (
        <i
          key={i}
          className="spark"
          style={{
            left: s.left,
            top: s.top,
            width: s.size,
            height: s.size,
            animationDelay: s.delay,
          }}
        />
      ))}

      {wantVideo && !calm && !failed && (
        <video
          src="/bg.mp4"
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          onCanPlay={() => setReady(true)}
          onError={() => setFailed(true)}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${
            ready ? "opacity-100" : "opacity-0"
          }`}
        />
      )}

      {/* Keeps the product readable on top of the motion */}
      <div className="absolute inset-0 bg-gradient-to-b from-night/55 via-night/30 to-night/85" />
    </div>
  );
}
