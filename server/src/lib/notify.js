import { sendNotification, setVapidDetails } from "web-push";
import { prisma } from "./prisma.js";

const naira = (n) => `₦${Number(n).toLocaleString("en-NG")}`;
const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );

/* ---------- Phone alerts (web push) ---------- */
let pushReady = false;
function setupPush() {
  if (pushReady) return true;
  const { VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY } = process.env;
  if (!VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY) return false;
  setVapidDetails(
    process.env.VAPID_SUBJECT ||
      `mailto:${process.env.ORDER_ALERT_EMAIL || "admin@example.com"}`,
    VAPID_PUBLIC_KEY,
    VAPID_PRIVATE_KEY,
  );
  pushReady = true;
  return true;
}

// Returns how many phones got the alert
export async function pushToSellers(sellerIds, payload) {
  if (!setupPush()) return 0;
  const subs = await prisma.pushSubscription.findMany({
    where: { sellerId: { in: sellerIds } },
  });
  let sent = 0;
  await Promise.all(
    subs.map(async (s) => {
      try {
        await sendNotification(
          { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
          JSON.stringify(payload),
        );
        sent += 1;
      } catch (err) {
        // 404/410 means that phone turned alerts off or removed the app
        if (err.statusCode === 404 || err.statusCode === 410) {
          await prisma.pushSubscription
            .delete({ where: { id: s.id } })
            .catch(() => {});
        } else {
          console.error("Push failed:", err.statusCode || err.message);
        }
      }
    }),
  );
  return sent;
}

/* ---------- Email (Resend) ---------- */
async function sendEmail({ to, subject, html }) {
  const key = process.env.RESEND_API_KEY;
  if (!key || !to) return false;
  const from = process.env.EMAIL_FROM || "Herssentials <onboarding@resend.dev>";
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ from, to: [to], subject, html }),
  });
  if (!res.ok)
    console.error(
      "Email failed:",
      res.status,
      await res.text().catch(() => ""),
    );
  return res.ok;
}

export function orderLines(order) {
  return order.items
    .map(
      (i) =>
        `<tr><td style="padding:6px 0">${esc(i.productName)} · Size ${esc(i.size)} · ${esc(i.color)}</td>` +
        `<td style="padding:6px 0;text-align:right">× ${i.quantity}</td>` +
        `<td style="padding:6px 0;text-align:right">${naira(i.unitPrice * i.quantity)}</td></tr>`,
    )
    .join("");
}

function totalsRows(order) {
  const subtotal =
    order.total - order.deliveryFee + (order.discountAmount || 0);
  const discountRow =
    order.discountAmount > 0
      ? `<tr><td colspan="2" style="padding:4px 0;color:#7a6a5e">Discount (${esc(order.discountCode)})</td><td style="text-align:right">-${naira(order.discountAmount)}</td></tr>`
      : "";
  const delivery =
    order.deliveryMethod === "PICKUP"
      ? "Pickup"
      : order.deliveryFee === 0
        ? "Free"
        : naira(order.deliveryFee);
  return (
    `<tr><td colspan="2" style="padding:4px 0;color:#7a6a5e">Items</td><td style="text-align:right">${naira(subtotal)}</td></tr>` +
    discountRow +
    `<tr><td colspan="2" style="padding:4px 0;color:#7a6a5e">Delivery</td><td style="text-align:right">${delivery}</td></tr>` +
    `<tr><td colspan="2" style="padding:8px 0;font-weight:bold">Total paid</td><td style="text-align:right;font-weight:bold">${naira(order.total)}</td></tr>`
  );
}

const wrap = (body) =>
  `<div style="font-family:Arial,sans-serif;color:#3f1a00;max-width:520px;margin:auto;padding:24px">${body}</div>`;

export function alertHtml(order) {
  const where =
    order.deliveryMethod === "PICKUP"
      ? "<b>Store pickup</b>"
      : `${esc(order.address)}, ${esc(order.city)}, ${esc(order.state)}`;
  return wrap(
    `<h2 style="margin:0 0 4px">New order ${naira(order.total)}</h2>` +
      `<p style="margin:0 0 16px;color:#7a6a5e">Reference ${esc(order.reference)}</p>` +
      `<table style="width:100%;border-collapse:collapse">${orderLines(order)}${totalsRows(order)}</table>` +
      `<p style="margin-top:20px"><b>${esc(order.customerName)}</b><br>${esc(order.customerPhone)}` +
      `${order.customerEmail ? "<br>" + esc(order.customerEmail) : ""}<br>${where}</p>` +
      `<p style="color:#7a6a5e">Open the Orders page in your dashboard to update its status.</p>`,
  );
}

export function receiptHtml(order) {
  const how =
    order.deliveryMethod === "PICKUP"
      ? "We will message you on WhatsApp with the pickup details."
      : "Delivery usually takes 3 to 5 days from our store to your doorstep.";
  return wrap(
    `<h2 style="margin:0 0 4px">Thank you, ${esc(order.customerName)}!</h2>` +
      `<p style="margin:0 0 16px;color:#7a6a5e">Your payment was received. Order ${esc(order.reference)}</p>` +
      `<table style="width:100%;border-collapse:collapse">${orderLines(order)}${totalsRows(order)}</table>` +
      `<p style="margin-top:20px">${how}</p>` +
      `<p style="color:#7a6a5e">Questions? Reply to this email or message us on WhatsApp.</p>` +
      `<p style="margin-top:24px"><b>Herssentials</b></p>`,
  );
}

/* ---------- One call after a new paid order ---------- */
export async function notifyNewOrder(order) {
  const variants = await prisma.variant.findMany({
    where: { id: { in: order.items.map((i) => i.variantId) } },
    select: { product: { select: { sellerId: true } } },
  });
  const sellerIds = [...new Set(variants.map((v) => v.product.sellerId))];
  const count = order.items.reduce((n, i) => n + i.quantity, 0);
  const where = order.deliveryMethod === "PICKUP" ? "Pickup" : order.state;

  await Promise.allSettled([
    pushToSellers(sellerIds, {
      title: `New order ${naira(order.total)}`,
      body: `${order.customerName} · ${count} item${count === 1 ? "" : "s"} · ${where}`,
      url: "/seller/orders",
    }),
    sendEmail({
      to: process.env.ORDER_ALERT_EMAIL,
      subject: `New order ${naira(order.total)} from ${order.customerName}`,
      html: alertHtml(order),
    }),
    // Receipts to customers need a verified sending domain (EMAIL_FROM)
    process.env.EMAIL_FROM && order.customerEmail
      ? sendEmail({
          to: order.customerEmail,
          subject: "Your Herssentials order",
          html: receiptHtml(order),
        })
      : Promise.resolve(),
  ]);
}
