// Link previews. WhatsApp, Instagram, Telegram and friends read the page's HTML to build
// the little card (photo, name, price). A normal single-page site gives every link the
// same HTML, so for those crawlers this function adds the right tags for each page.
const NAME = "Herssentials";
const TAGLINE =
  "Effortless outfits for women. Pick your size and colour and pay securely.";

const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );

// Full garment on a cream card, as a jpg every app can read
function previewImage(url, origin) {
  if (!url) return `${origin}/og-default.jpg`;
  const t = "c_pad,b_rgb:F6EEE2,w_1200,h_630,f_jpg,q_auto";
  if (!url.includes("/upload/")) return url;
  return /\/upload\/[^/]*,[^/]*\//.test(url)
    ? url.replace(/\/upload\/[^/]*,[^/]*\//, `/upload/${t}/`)
    : url.replace("/upload/", `/upload/${t}/`);
}

export function buildTags({ title, description, image, url, price }) {
  const tags = [
    `<meta name="description" content="${esc(description)}" />`,
    `<meta property="og:site_name" content="${NAME}" />`,
    `<meta property="og:type" content="${price ? "product" : "website"}" />`,
    `<meta property="og:title" content="${esc(title)}" />`,
    `<meta property="og:description" content="${esc(description)}" />`,
    `<meta property="og:image" content="${esc(image)}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:url" content="${esc(url)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${esc(title)}" />`,
    `<meta name="twitter:description" content="${esc(description)}" />`,
    `<meta name="twitter:image" content="${esc(image)}" />`,
  ];
  if (price) {
    tags.push(`<meta property="product:price:amount" content="${price}" />`);
    tags.push(`<meta property="product:price:currency" content="NGN" />`);
  }
  return tags.join("\n    ");
}

// Swap the page's own title and tags for ours
export function inject(html, tags, title) {
  return html
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${esc(title)}</title>`)
    .replace(
      /<meta\s+(name="description"|property="og:[a-z:_]+"|name="twitter:[a-z:_]+")[^>]*>\s*/gi,
      "",
    )
    .replace("</head>", `    ${tags}\n  </head>`);
}

export default async function handler(req, res) {
  const proto = req.headers["x-forwarded-proto"] || "https";
  const host = req.headers["x-forwarded-host"] || req.headers.host;
  const origin = `${proto}://${host}`;
  const path = `/${String(req.query.path || "").replace(/^\/+/, "")}`;
  const apiBase = (
    process.env.VITE_API_URL ||
    process.env.API_URL ||
    ""
  ).replace(/\/$/, "");

  let html;
  try {
    html = await (
      await fetch(`${origin}/index.html`, { signal: AbortSignal.timeout(5000) })
    ).text();
  } catch {
    res.status(502).send("Please try again in a moment.");
    return;
  }

  let page = {
    title: `${NAME} | Effortless outfits for women`,
    description: TAGLINE,
    image: `${origin}/og-default.jpg`,
    url: `${origin}${path}`,
  };

  const m = path.match(/^\/p\/([^/]+)\/?$/);
  if (m && apiBase) {
    try {
      const r = await fetch(
        `${apiBase}/api/products/public/${encodeURIComponent(m[1])}`,
        { signal: AbortSignal.timeout(4000) },
      );
      if (r.ok) {
        const p = await r.json();
        const price = `₦${Number(p.price).toLocaleString("en-NG")}`;
        const about = (p.description || "").replace(/\s+/g, " ").slice(0, 110);
        page = {
          title: `${p.name} | ${NAME}`,
          description: `${price}${about ? ` · ${about}` : ""} · Order in your size and colour.`,
          image: previewImage(p.images?.[0], origin),
          url: `${origin}${path}`,
          price: p.price,
        };
      }
    } catch {
      /* server asleep or slow: fall back to the general preview */
    }
  }

  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader(
    "Cache-Control",
    "public, s-maxage=60, stale-while-revalidate=600",
  );
  res.status(200).send(inject(html, buildTags(page), page.title));
}
