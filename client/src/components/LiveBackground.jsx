const sparkles = Array.from({ length: 14 }, (_, i) => ({
  left: `${(i * 37 + 11) % 100}%`,
  top: `${(i * 53 + 7) % 100}%`,
  delay: `${(i * 0.7) % 5}s`,
  size: 2 + (i % 3),
}));

export default function LiveBackground() {
  return (
    <div aria-hidden className="fixed inset-0 -z-10 overflow-hidden bg-cream">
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
    </div>
  );
}
