import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { API } from "../lib/api";
import usePageTitle from "../hooks/usePageTitle";
import { useCart } from "../lib/cartContext";
import { BRAND, waLink } from "../lib/brand";
import { videoPoster, videoSrc } from "../lib/video";
import { parseSizeGuide } from "../lib/sizeGuide";
import SizeGuide from "../components/SizeGuide";

const ease = [0.22, 1, 0.36, 1];
const list = {
  hidden: {},
  show: { transition: { staggerChildren: 0.12, delayChildren: 0.8 } },
};
const item = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.7, ease } },
};

function Chip({ label, active, disabled, dim, onClick, group, thumb }) {
  return (
    <motion.button
      whileTap={{ scale: 0.94 }}
      disabled={disabled}
      onClick={onClick}
      className={`relative rounded-full border border-cocoa/15 px-5 py-2.5 text-sm font-medium ${
        disabled ? "line-through opacity-30" : dim ? "opacity-60" : ""
      }`}
    >
      {active && (
        <motion.span
          layoutId={`pill-${group}`}
          className="foil absolute inset-0 rounded-full"
          transition={{ type: "spring", stiffness: 400, damping: 32 }}
        />
      )}
      <span
        className={`relative flex items-center gap-2 ${active ? "text-cream" : "text-cocoa/85"}`}
      >
        {thumb && (
          <img
            src={thumb}
            alt=""
            className="h-5 w-5 rounded-full object-cover"
          />
        )}
        {label}
      </span>
    </motion.button>
  );
}

export default function ProductPage() {
  const { slug } = useParams();
  const reduce = useReducedMotion();
  const [product, setProduct] = useState(null);
  const [error, setError] = useState("");
  const [size, setSize] = useState("");
  const [color, setColor] = useState("");
  const [qty, setQty] = useState(1);
  const [picked, setPicked] = useState(null); // a thumbnail the customer tapped

  usePageTitle(product?.name);
  const bag = useCart();
  const [showVideo, setShowVideo] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [guideRows, setGuideRows] = useState([]);

  // The size chart, if she has added one
  useEffect(() => {
    fetch(`${API}/api/settings/size-guide`)
      .then((r) => (r.ok ? r.json() : { text: "" }))
      .then((d) => setGuideRows(parseSizeGuide(d.text)))
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetch(`${API}/api/products/public/${slug}`)
      .then((r) => {
        if (!r.ok)
          throw new Error(
            "We couldn't find this piece. Check the link or message the seller on Instagram.",
          );
        return r.json();
      })
      .then((p) => {
        setProduct(p);
        const onlySizes = [...new Set(p.variants.map((v) => v.size))];
        const onlyColors = [...new Set(p.variants.map((v) => v.color))];
        if (onlySizes.length === 1) setSize(onlySizes[0]);
        if (onlyColors.length === 1) setColor(onlyColors[0]);
      })
      .catch((e) => setError(e.message));
  }, [slug]);

  if (error)
    return (
      <p className="mx-auto max-w-sm p-10 text-center text-cocoa/80">{error}</p>
    );
  if (!product)
    return (
      <div className="mx-auto max-w-md p-6">
        <div className="foil aspect-[4/5] rounded-[2.5rem] opacity-20" />
      </div>
    );

  const sizes = [...new Set(product.variants.map((v) => v.size))];
  const colors = [...new Set(product.variants.map((v) => v.color))];
  // A size/color is only locked when it is out of stock in every combination
  const sizeInStock = (s) =>
    product.variants.some((v) => v.size === s && v.stock > 0);
  const colorInStock = (c) =>
    product.variants.some((v) => v.color === c && v.stock > 0);
  const stockOf = (s, c) =>
    product.variants.find((v) => v.size === s && v.color === c)?.stock ?? 0;

  // Picking a size or color moves the other one if that combination is not in stock
  function pickSize(s) {
    setSize(s);
    setPicked(null);
    if (color && stockOf(s, color) <= 0) {
      const alt = product.variants.find((v) => v.size === s && v.stock > 0);
      if (alt) setColor(alt.color);
    }
  }
  function pickColor(c) {
    setColor(c);
    setPicked(null);
    setShowVideo(false);
    if (size && stockOf(size, c) <= 0) {
      const alt = product.variants.find((v) => v.color === c && v.stock > 0);
      if (alt) setSize(alt.size);
    }
  }
  const selected = product.variants.find(
    (v) => v.size === size && v.color === color,
  );
  const ready = !product.soldOut && selected && selected.stock > 0;
  const maxQty = selected?.stock || 1;
  const shownQty = Math.min(qty, maxQty);

  // The big photo follows what the customer picks: a tapped thumbnail, then the color photo, then the cover
  const colorPhoto = color ? product.colorImages?.[color.toLowerCase()] : null;
  const mainImage = picked || colorPhoto || product.images[0];
  const hasPick = Boolean(size || color);

  // What goes into the bag
  const bagItem = selected && {
    variantId: selected.id,
    slug: product.slug,
    name: product.name,
    image: colorPhoto || product.images[0] || null,
    size: selected.size,
    color: selected.color,
    price: product.price,
    stock: selected.stock,
  };
  const addToBag = () => {
    bag.add(bagItem, shownQty);
    bag.openCart(); // shows the bag, with Continue shopping and Checkout
  };
  const buyNow = () => {
    bag.add(bagItem, shownQty);
    bag.startCheckout();
  };

  // A ready-made WhatsApp message with her pick and the link, so ordering by chat is one tap
  const pageLink = typeof window === "undefined" ? "" : window.location.href;
  const waText = selected
    ? `Hello ${BRAND}, I would like to order:\n${product.name}\nSize ${selected.size}, ${selected.color}, Qty ${shownQty}\n₦${(product.price * shownQty).toLocaleString()}\n${pageLink}`
    : `Hello ${BRAND}, I am interested in ${product.name} (₦${product.price.toLocaleString()}).\n${pageLink}`;

  const buttonLabel = product.soldOut
    ? "Sold out"
    : !size || !color
      ? "Choose size and color"
      : !ready
        ? "Not available"
        : "Buy this item";

  return (
    <main className="mx-auto min-h-screen max-w-md pb-36 md:max-w-5xl">
      <div className="flex items-center gap-4 px-6 pb-3 pt-5 text-sm md:px-10">
        <Link
          to="/"
          className="inline-flex items-center gap-2 rounded-full border border-cocoa/25 bg-paper/80 px-4 py-2 font-medium"
        >
          <span aria-hidden>←</span> Home
        </Link>
        <Link to="/shop" className="underline underline-offset-4">
          See all pieces
        </Link>
      </div>
      <div className="md:grid md:grid-cols-2 md:items-start md:gap-10 md:px-6">
        {/* Left: photo */}
        <div className="md:sticky md:top-28">
          <motion.div
            initial={reduce ? false : { clipPath: "inset(0 0 100% 0)" }}
            animate={{ clipPath: "inset(0 0 0% 0)" }}
            transition={{ duration: 1, ease }}
            className="relative mx-4 aspect-[4/5] overflow-hidden rounded-[2rem] md:mx-0 md:max-h-[78vh] shadow-2xl shadow-cocoa/30"
          >
            {showVideo && product.video ? (
              <video
                key="product-video"
                src={videoSrc(product.video)}
                poster={videoPoster(product.video)}
                controls
                autoPlay
                muted
                loop
                playsInline
                className="absolute inset-0 h-full w-full object-cover"
              />
            ) : mainImage ? (
              <AnimatePresence initial={false}>
                <motion.img
                  key={mainImage}
                  src={mainImage}
                  alt={color ? `${product.name} in ${color}` : product.name}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.45 }}
                  className={`absolute inset-0 h-full w-full object-cover ${product.soldOut ? "grayscale" : ""}`}
                />
              </AnimatePresence>
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-sand via-[#4a1d7a] to-cream">
                <span className="foil foil-text font-display text-[9rem] leading-none">
                  {product.name[0]}
                </span>
              </div>
            )}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-cream/70 via-transparent to-transparent" />
            {!product.soldOut && hasPick && !showVideo && (
              <div className="absolute inset-x-4 bottom-4 flex flex-wrap gap-2">
                {size && (
                  <span className="rounded-full bg-paper/90 px-3 py-1 text-xs font-medium backdrop-blur">
                    Size {size}
                  </span>
                )}
                {color && (
                  <span className="rounded-full bg-paper/90 px-3 py-1 text-xs font-medium backdrop-blur">
                    {color}
                  </span>
                )}
                {size && color && (
                  <span className="rounded-full bg-paper/90 px-3 py-1 text-xs font-medium backdrop-blur">
                    Qty {shownQty}
                  </span>
                )}
              </div>
            )}
            {product.soldOut && (
              <span className="absolute left-5 top-5 rounded-full bg-paper/90 px-4 py-1.5 text-sm font-semibold backdrop-blur">
                Sold out
              </span>
            )}
          </motion.div>

          {(product.images.length > 1 || product.video) && (
            <div className="mx-4 mt-3 flex gap-2 overflow-x-auto md:mx-0">
              {product.video && (
                <button
                  onClick={() => setShowVideo(true)}
                  aria-label="Play video"
                  className={`relative h-16 w-14 shrink-0 overflow-hidden rounded-xl border ${
                    showVideo ? "border-tan" : "border-cocoa/15"
                  }`}
                >
                  <img
                    src={videoPoster(product.video)}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute inset-0 grid place-items-center bg-cocoa/30 text-cream">
                    ▶
                  </span>
                </button>
              )}
              {product.images.map((url) => (
                <button
                  key={url}
                  onClick={() => {
                    setPicked(url);
                    setShowVideo(false);
                  }}
                  className={`h-16 w-14 shrink-0 overflow-hidden rounded-xl border ${
                    mainImage === url && !showVideo
                      ? "border-tan"
                      : "border-cocoa/15"
                  }`}
                >
                  <img
                    src={url}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: choices */}
        <motion.section
          variants={list}
          initial={reduce ? false : "hidden"}
          animate="show"
          className="relative mx-4 mt-4 rounded-[2rem] bg-paper/85 px-6 pb-8 pt-8 md:mx-0 md:mt-0"
        >
          <motion.h1
            variants={item}
            className="font-display text-4xl font-bold leading-tight"
          >
            {product.name}
          </motion.h1>
          <motion.p
            variants={item}
            className="foil foil-text font-display mt-1 text-4xl font-bold"
          >
            ₦{product.price.toLocaleString()}
          </motion.p>
          {product.description && (
            <motion.p variants={item} className="mt-3 text-cocoa/70">
              {product.description}
            </motion.p>
          )}

          {product.soldOut ? (
            <motion.p
              variants={item}
              className="mt-8 rounded-2xl border border-cocoa/10 p-5 text-cocoa/80"
            >
              This piece has found its owner. Message the seller on Instagram to
              ask about the next one.
            </motion.p>
          ) : (
            <>
              <motion.div
                variants={item}
                className="mt-8 flex items-center justify-between text-sm"
              >
                <span className="text-cocoa/60">Size</span>
                {guideRows.length > 1 && (
                  <button
                    onClick={() => setGuideOpen(true)}
                    className="underline underline-offset-4"
                  >
                    Size guide
                  </button>
                )}
              </motion.div>
              <motion.div variants={item} className="mt-2 flex flex-wrap gap-2">
                {sizes.map((s) => (
                  <Chip
                    key={s}
                    group="size"
                    label={s}
                    active={size === s}
                    disabled={!sizeInStock(s)}
                    dim={Boolean(color) && stockOf(s, color) <= 0}
                    onClick={() => pickSize(s)}
                  />
                ))}
              </motion.div>

              <motion.p variants={item} className="mt-6 text-sm text-cocoa/60">
                Color
              </motion.p>
              <motion.div variants={item} className="mt-2 flex flex-wrap gap-2">
                {colors.map((c) => (
                  <Chip
                    key={c}
                    group="color"
                    label={c}
                    active={color === c}
                    thumb={product.colorImages?.[c.toLowerCase()]}
                    disabled={!colorInStock(c)}
                    dim={Boolean(size) && stockOf(size, c) <= 0}
                    onClick={() => pickColor(c)}
                  />
                ))}
              </motion.div>

              {hasPick && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-6 rounded-2xl border border-tan/30 bg-cocoa/5 p-4 text-sm"
                >
                  <p className="text-cocoa/60">Your pick</p>
                  <p className="mt-1 font-medium">
                    {[size && `Size ${size}`, color, `Qty ${shownQty}`]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </motion.div>
              )}

              {selected && selected.stock > 0 && selected.stock <= 3 && (
                <p className="mt-4 text-sm font-medium text-rose">
                  Only {selected.stock} left
                </p>
              )}

              <motion.div
                variants={item}
                className="mt-6 flex items-center gap-5"
              >
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  onClick={() => setQty(Math.max(1, shownQty - 1))}
                  disabled={!selected}
                  className="h-10 w-10 rounded-full border border-cocoa/15 text-lg disabled:opacity-30"
                >
                  −
                </motion.button>
                <motion.span
                  key={shownQty}
                  initial={{ y: 8, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  className="w-6 text-center text-xl"
                >
                  {shownQty}
                </motion.span>
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  onClick={() => setQty(Math.min(maxQty, shownQty + 1))}
                  disabled={!selected || shownQty >= maxQty}
                  className="h-10 w-10 rounded-full border border-cocoa/15 text-lg disabled:opacity-30"
                >
                  +
                </motion.button>
              </motion.div>
              {!selected && (
                <p className="mt-2 text-xs text-cocoa/60">
                  Pick a size and color to set the quantity.
                </p>
              )}
              {selected && shownQty >= maxQty && (
                <p className="mt-2 text-xs text-cocoa/60">
                  That is the most we have in this size and color.
                </p>
              )}
            </>
          )}
          <a
            href={waLink(waText)}
            target="_blank"
            rel="noreferrer"
            className="mt-6 block rounded-full border border-cocoa/30 py-3 text-center text-sm font-semibold"
          >
            Order on WhatsApp instead
          </a>
        </motion.section>
      </div>

      {/* Buy bar */}
      <div className="fixed inset-x-0 bottom-0 z-10 border-t border-cocoa/10 bg-paper/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-md items-center gap-3 px-4 py-3 md:max-w-5xl md:justify-end md:gap-4 md:px-10">
          <div className="shrink-0">
            <p className="text-xs text-cocoa/60">Total</p>
            <p className="font-display text-lg font-bold md:text-xl">
              ₦{(product.price * shownQty).toLocaleString()}
            </p>
          </div>
          {ready ? (
            <>
              <motion.button
                whileTap={{ scale: 0.97 }}
                onClick={addToBag}
                className="flex-1 rounded-full border border-cocoa/40 py-3.5 text-sm font-semibold md:max-w-[12rem] md:text-base"
              >
                Add to bag
              </motion.button>
              <motion.button
                whileTap={{ scale: 0.97 }}
                onClick={buyNow}
                className="foil flex-1 rounded-full py-3.5 text-sm font-semibold text-cream md:max-w-[12rem] md:text-base"
              >
                Buy now
              </motion.button>
            </>
          ) : (
            <button
              disabled
              className="foil flex-1 rounded-full py-3.5 text-sm font-semibold text-cream disabled:opacity-40 disabled:[animation:none] md:max-w-sm md:text-base"
            >
              {buttonLabel}
            </button>
          )}
        </div>
      </div>
      {guideOpen && (
        <SizeGuide rows={guideRows} onClose={() => setGuideOpen(false)} />
      )}
    </main>
  );
}
