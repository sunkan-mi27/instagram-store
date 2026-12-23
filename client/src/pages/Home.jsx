import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
import { API } from "../lib/api";
import {
  BRAND,
  INSTAGRAM,
  TAGLINE,
  TIKTOK,
  instaLink,
  tiktokLink,
  waLink,
} from "../lib/brand";
import InstallButton from "../components/InstallButton";
import NotifyButton from "../components/NotifyButton";
import LoopVideo from "../components/LoopVideo";
import ProductCard from "../components/ProductCard";
import Tilt from "../components/Tilt";
import usePageTitle from "../hooks/usePageTitle";

const ease = [0.22, 1, 0.36, 1];

function Reveal({ children, className = "" }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.8, ease }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

function Hero() {
  return (
    <section className="relative mx-auto grid max-w-6xl items-center gap-10 px-6 pb-20 pt-10 md:grid-cols-2 md:pt-16">
      <div>
        <p className="text-xs uppercase tracking-[0.35em] text-tan">
          Women&apos;s fashion
        </p>
        <h1 className="mt-4 font-display text-5xl font-bold leading-[1.05] md:text-7xl">
          Effortless outfits.
          <span className="mt-2 block font-medium italic text-tan">
            Nothing to worry about.
          </span>
        </h1>
        <p className="mt-6 max-w-md text-cocoa/70">
          Beautiful pieces, ready to wear. Choose your size and colour and pay
          securely.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            to="/shop"
            className="foil rounded-full px-7 py-3.5 font-semibold text-cream"
          >
            Shop the collection
          </Link>
          <a
            href={waLink()}
            target="_blank"
            rel="noreferrer"
            className="rounded-full border border-cocoa/30 px-7 py-3.5 font-semibold"
          >
            Chat on WhatsApp
          </a>
        </div>
      </div>

      <div className="relative mx-auto w-full max-w-sm">
        <img
          src="/logo-mark-brown.png"
          alt=""
          aria-hidden
          className="sway absolute -left-10 -top-8 z-10 w-28 opacity-90 md:-left-16 md:w-36"
        />
        <Tilt max={9}>
          <div className="aspect-[3/4] overflow-hidden rounded-b-3xl rounded-t-[999px] bg-sand shadow-2xl shadow-cocoa/30">
            <LoopVideo
              src="/videos/hero.mp4"
              poster="/videos/hero.jpg"
              position="50% 30%"
              className="h-full w-full object-cover"
            />
          </div>
        </Tilt>
      </div>
    </section>
  );
}

function Banners() {
  const [banners, setBanners] = useState([]);
  useEffect(() => {
    fetch(`${API}/api/banners`)
      .then((r) => (r.ok ? r.json() : []))
      .then(setBanners)
      .catch(() => {});
  }, []);
  if (banners.length === 0) return null;

  return (
    <section className="mx-auto mt-6 max-w-6xl px-6">
      <div className="-mx-6 flex snap-x snap-mandatory gap-4 overflow-x-auto px-6 pb-2 md:mx-0 md:px-0">
        {banners.map((b) => {
          const card = (
            <div className="relative flex aspect-[16/9] items-center overflow-hidden rounded-3xl bg-cocoa text-cream shadow-lg shadow-cocoa/20">
              {b.image && (
                <img
                  src={b.image}
                  alt=""
                  className="absolute inset-0 h-full w-full object-cover"
                />
              )}
              {b.image && (
                <div className="absolute inset-0 bg-gradient-to-r from-cocoa/85 via-cocoa/45 to-transparent" />
              )}
              <div className="relative max-w-[75%] p-6 md:p-10">
                <h3 className="font-display text-2xl font-bold md:text-4xl">
                  {b.title}
                </h3>
                {b.subtitle && (
                  <p className="mt-2 text-sm text-cream/80 md:text-base">
                    {b.subtitle}
                  </p>
                )}
                {b.buttonText && (
                  <span className="mt-4 inline-block rounded-full bg-cream px-5 py-2 text-sm font-semibold text-cocoa">
                    {b.buttonText}
                  </span>
                )}
              </div>
            </div>
          );
          const size =
            banners.length === 1
              ? "w-full"
              : "w-[88%] shrink-0 snap-center md:w-[48%]";
          if (b.link.startsWith("/")) {
            return (
              <Link key={b.id} to={b.link} className={size}>
                {card}
              </Link>
            );
          }
          if (b.link.startsWith("https://")) {
            return (
              <a
                key={b.id}
                href={b.link}
                target="_blank"
                rel="noreferrer"
                className={size}
              >
                {card}
              </a>
            );
          }
          return (
            <div key={b.id} className={size}>
              {card}
            </div>
          );
        })}
      </div>
    </section>
  );
}

function Strip() {
  const words = ["HERSSENTIALS", "EFFORTLESS", "ELEGANT", "YOURS"];
  const row = words.flatMap((w) => [w, "✦"]);
  return (
    <div
      aria-hidden
      className="overflow-hidden border-y border-cocoa/15 bg-paper/60 py-4"
    >
      <div className="marquee font-display text-xl font-bold tracking-[0.3em] text-cocoa/80">
        {[0, 1].map((n) => (
          <div key={n} className="flex shrink-0 gap-10 pr-10">
            {row.map((w, i) => (
              <span key={i}>{w}</span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

// The video card grows and turns in 3D as you scroll; words change beside it
function Story() {
  const reduce = useReducedMotion();
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end end"],
  });
  const scale = useTransform(scrollYProgress, [0, 0.3], [0.78, 1]);
  const rotateY = useTransform(scrollYProgress, [0, 0.3, 1], [-20, 0, 14]);
  const o1 = useTransform(scrollYProgress, [0, 0.12, 0.28, 0.38], [0, 1, 1, 0]);
  const o2 = useTransform(
    scrollYProgress,
    [0.34, 0.48, 0.62, 0.72],
    [0, 1, 1, 0],
  );
  const o3 = useTransform(scrollYProgress, [0.68, 0.82, 1], [0, 1, 1]);

  const lines = [
    { o: o1, big: "Effortless.", small: "Pieces that work without trying." },
    { o: o2, big: "Elegant.", small: "Made to be noticed." },
    { o: o3, big: "Yours.", small: "Pick your size and colour." },
  ];

  return (
    <section ref={ref} className="relative mt-24 h-[260vh] bg-cocoa text-cream">
      <div className="sticky top-0 flex h-screen items-center overflow-hidden">
        <div className="mx-auto grid w-full max-w-6xl items-center gap-4 px-6 md:grid-cols-2 md:gap-10">
          <div className="relative h-32 md:h-72">
            {lines.map((l) => (
              <motion.div
                key={l.big}
                style={{ opacity: l.o }}
                className="absolute inset-0 flex flex-col justify-center"
              >
                <h2 className="font-display text-5xl font-bold md:text-7xl">
                  {l.big}
                </h2>
                <p className="mt-3 text-cream/70">{l.small}</p>
              </motion.div>
            ))}
          </div>
          <div style={{ perspective: 1000 }} className="flex justify-center">
            <motion.div
              style={{
                scale: reduce ? 1 : scale,
                rotateY: reduce ? 0 : rotateY,
                transformStyle: "preserve-3d",
              }}
              className="aspect-[9/16] h-[52vh] overflow-hidden rounded-3xl shadow-2xl shadow-black/50 md:h-[72vh]"
            >
              <LoopVideo
                src="/videos/model.mp4"
                poster="/videos/model.jpg"
                className="h-full w-full object-cover"
              />
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}

function NewIn({ products }) {
  if (products && products.length === 0) return null;
  return (
    <section className="mx-auto mt-24 max-w-6xl px-6">
      <Reveal className="flex items-end justify-between">
        <h2 className="font-display text-4xl font-bold md:text-5xl">New in</h2>
        <Link
          to="/shop"
          className="text-sm font-medium underline underline-offset-4"
        >
          View all
        </Link>
      </Reveal>
      <div className="mt-8 grid grid-cols-2 gap-5 md:grid-cols-4">
        {products
          ? products
              .slice(0, 8)
              .map((p) => <ProductCard key={p.slug} product={p} arch />)
          : Array.from({ length: 4 }, (_, i) => (
              <div
                key={i}
                className="aspect-[3/4] animate-pulse rounded-b-2xl rounded-t-[999px] bg-sand"
              />
            ))}
      </div>
    </section>
  );
}

function Lookbook() {
  const items = [
    {
      src: "/videos/rose.mp4",
      poster: "/videos/rose.jpg",
      pos: "50% 40%",
      label: "On the rack",
    },
    {
      src: "/videos/outfits.mp4",
      poster: "/videos/outfits.jpg",
      pos: "50% 85%",
      label: "Styled",
    },
  ];
  return (
    <section className="mx-auto mt-24 max-w-6xl px-6">
      <Reveal>
        <h2 className="font-display text-4xl font-bold md:text-5xl">
          The lookbook
        </h2>
        <p className="mt-3 max-w-md text-cocoa/70">{TAGLINE}</p>
      </Reveal>
      <div className="mt-8 grid grid-cols-2 gap-5">
        {items.map((it) => (
          <Reveal key={it.label}>
            <Tilt max={7}>
              <div className="aspect-[3/4] overflow-hidden rounded-3xl bg-sand shadow-xl shadow-cocoa/20">
                <LoopVideo
                  src={it.src}
                  poster={it.poster}
                  position={it.pos}
                  className="h-full w-full object-cover"
                />
              </div>
            </Tilt>
            <p className="mt-3 text-sm uppercase tracking-[0.25em] text-tan">
              {it.label}
            </p>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function Contact() {
  return (
    <section className="mx-auto mt-24 max-w-6xl px-6">
      <Reveal className="rounded-3xl bg-sand px-6 py-14 text-center md:py-20">
        <h2 className="font-display text-4xl font-bold md:text-5xl">
          Can&apos;t find your perfect piece?
        </h2>
        <p className="mx-auto mt-4 max-w-md text-cocoa/70">
          Message {BRAND} and we will help you find it. New pieces are posted on
          Instagram and TikTok first.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <a
            href={waLink()}
            target="_blank"
            rel="noreferrer"
            className="foil rounded-full px-7 py-3.5 font-semibold text-cream"
          >
            Chat on WhatsApp
          </a>
          <a
            href={instaLink}
            target="_blank"
            rel="noreferrer"
            className="rounded-full border border-cocoa/30 px-7 py-3.5 font-semibold"
          >
            Follow @{INSTAGRAM}
          </a>
          <a
            href={tiktokLink}
            target="_blank"
            rel="noreferrer"
            className="rounded-full border border-cocoa/30 px-7 py-3.5 font-semibold"
          >
            TikTok @{TIKTOK}
          </a>
        </div>
        <div className="mt-6 flex flex-wrap items-start justify-center gap-x-8 gap-y-3 text-sm">
          <InstallButton
            className="underline underline-offset-4 hover:no-underline"
            hintClassName="mt-2 text-xs text-cocoa/60"
          />
          <NotifyButton label="Get new-arrival alerts" />
        </div>
      </Reveal>
    </section>
  );
}

export default function Home() {
  usePageTitle("Effortless outfits");
  const [products, setProducts] = useState(null);
  useEffect(() => {
    fetch(`${API}/api/products/public`)
      .then((r) => (r.ok ? r.json() : []))
      .then(setProducts)
      .catch(() => setProducts([]));
  }, []);

  return (
    <main>
      <Hero />
      <Banners />
      <Strip />
      <Story />
      <NewIn products={products} />
      <Lookbook />
      <Contact />
    </main>
  );
}
