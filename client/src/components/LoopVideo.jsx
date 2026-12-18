import { useEffect, useRef, useState } from "react";

// Plays a short silent loop. Shows the still photo instead for people who
// asked for less motion or are on a slow / data-saving connection.
function canPlayVideo() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches)
    return false;
  const c = navigator.connection;
  if (c && (c.saveData || ["slow-2g", "2g"].includes(c.effectiveType)))
    return false;
  return true;
}

export default function LoopVideo({
  src,
  poster,
  className = "",
  position = "50% 50%",
}) {
  const ref = useRef(null);
  const [play] = useState(canPlayVideo);

  // Only run while it is on screen, to save battery and data
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) el.play().catch(() => {});
        else el.pause();
      },
      { threshold: 0.2 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [play]);

  const style = { objectPosition: position };
  if (!play)
    return <img src={poster} alt="" className={className} style={style} />;
  return (
    <video
      ref={ref}
      src={src}
      poster={poster}
      muted
      loop
      playsInline
      preload="metadata"
      className={className}
      style={style}
    />
  );
}
