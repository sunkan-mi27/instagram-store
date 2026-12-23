import { Router } from "express";
import crypto from "node:crypto";
import rateLimit from "express-rate-limit";
import { prisma } from "../lib/prisma.js";
import { requireAuth } from "../middleware/auth.js";
import { checkoutSchema, firstError } from "../lib/validate.js";
import { deliveryFee } from "../lib/delivery.js";
import { loadDelivery } from "../lib/deliveryStore.js";
import { notifyNewOrder, notifyOrderStatus } from "../lib/notify.js";
import { optionalCustomer } from "../lib/customerAuth.js";
import { loadCheckout } from "../lib/checkoutSettings.js";
import { evaluateDiscount } from "../lib/discount.js";

const router = Router();
const PAYSTACK = "https://api.paystack.co";
const CLIENT_URL = (process.env.CLIENT_URL || "http://localhost:5173").replace(
  /\/$/,
  "",
);

async function paystack(path, options = {}) {
  const res = await fetch(`${PAYSTACK}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
      "Content-Type": "application/json",
    },
  });
  return res.json();
}

const checkoutLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many attempts. Try again later." },
});

const verifyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many attempts. Try again later." },
});

// Ask Paystack if this order was paid. If yes, mark it PAID and take the stock out.
// The customer coming back to the site AND Paystack's webhook can both call this safely:
// only the first one to arrive changes anything.
async function settleOrder(reference) {
  const order = await prisma.order.findUnique({
    where: { reference },
    include: { items: true },
  });
  if (!order) return null;
  if (order.status !== "PENDING") return order;

  const result = await paystack(
    `/transaction/verify/${encodeURIComponent(reference)}`,
  );
  const data = result?.data;
  if (!result?.status || !data || data.status !== "success") return order;

  // Never trust a payment whose amount does not match our own total
  if (data.amount !== order.total * 100 || data.currency !== "NGN") {
    console.error("Payment amount mismatch for", reference);
    return order;
  }

  const settled = await prisma.$transaction(async (tx) => {
    const claimed = await tx.order.updateMany({
      where: { id: order.id, status: "PENDING" },
      data: { status: "PAID" },
    });
    if (claimed.count === 1) {
      if (order.discountCode) {
        await tx.discount.updateMany({
          where: { code: order.discountCode },
          data: { usedCount: { increment: 1 } },
        });
      }
      for (const item of order.items) {
        const taken = await tx.variant.updateMany({
          where: { id: item.variantId, stock: { gte: item.quantity } },
          data: { stock: { decrement: item.quantity } },
        });
        if (taken.count === 0) {
          // Two people paid for the last piece at the same moment. Seller must sort it out.
          console.warn(
            `Stock ran out for variant ${item.variantId} on order ${reference}`,
          );
          await tx.variant.updateMany({
            where: { id: item.variantId },
            data: { stock: 0 },
          });
        }
      }
    }
    const updated = await tx.order.findUnique({
      where: { id: order.id },
      include: { items: true },
    });
    return { updated, first: claimed.count === 1 };
  });

  // Only the first confirmation sends alerts. A failed alert never blocks the order.
  if (settled.first) {
    notifyNewOrder(settled.updated).catch((err) =>
      console.error("Alert failed:", err.message),
    );
  }
  return settled.updated;
}

// Customer starts checkout
router.post("/", checkoutLimiter, optionalCustomer, async (req, res) => {
  if (!process.env.PAYSTACK_SECRET_KEY) {
    return res.status(503).json({
      message: "Payments are not set up yet. Please message the seller.",
    });
  }
  const rules = await loadCheckout();
  if (rules.requireAccount && !req.customerId) {
    return res
      .status(401)
      .json({ message: "Please sign in to check out", code: "LOGIN_REQUIRED" });
  }
  const parsed = checkoutSchema.safeParse(req.body);
  if (!parsed.success)
    return res.status(400).json({ message: firstError(parsed.error) });
  const { items, ...customer } = parsed.data;

  // Join duplicates, then read prices and stock from OUR database, never from the browser
  const wanted = new Map();
  for (const it of items) {
    wanted.set(it.variantId, (wanted.get(it.variantId) || 0) + it.quantity);
  }
  const variants = await prisma.variant.findMany({
    where: { id: { in: [...wanted.keys()] } },
    include: { product: true },
  });
  if (variants.length !== wanted.size) {
    return res
      .status(400)
      .json({ message: "One of the items is no longer available" });
  }

  let subtotal = 0;
  const orderItems = [];
  for (const v of variants) {
    const quantity = wanted.get(v.id);
    if (!v.product.isActive || v.stock < quantity) {
      return res.status(409).json({
        message: `${v.product.name} (${v.size}, ${v.color}) is no longer available in that quantity`,
      });
    }
    subtotal += v.product.price * quantity;
    orderItems.push({
      variantId: v.id,
      productName: v.product.name,
      size: v.size,
      color: v.color,
      quantity,
      unitPrice: v.product.price,
    });
  }

  // The fee is worked out here from her saved settings, never taken from the browser
  const delivery = await loadDelivery();
  const fee = deliveryFee(
    delivery,
    customer.deliveryMethod,
    customer.state,
    subtotal,
  );
  if (fee === null) {
    return res.status(400).json({
      message:
        customer.deliveryMethod === "PICKUP"
          ? "Pickup is not available right now"
          : "We do not deliver to that state yet",
    });
  }

  // Optional discount code, checked again here so it cannot be faked from the browser
  let discountAmount = 0;
  let discountCode = "";
  if (customer.discountCode) {
    const d = await prisma.discount.findUnique({
      where: { code: customer.discountCode.toUpperCase() },
    });
    const r = evaluateDiscount(d, subtotal);
    if (!r.ok) return res.status(400).json({ message: r.message });
    discountAmount = r.amount;
    discountCode = d.code;
  }
  const total = subtotal - discountAmount + fee;
  const place =
    customer.deliveryMethod === "PICKUP"
      ? { address: "Store pickup", city: "-", state: "-" }
      : {};

  const reference = `HE-${Date.now().toString(36)}-${crypto.randomBytes(4).toString("hex")}`;
  const order = await prisma.order.create({
    data: {
      reference,
      ...customer,
      ...place,
      deliveryFee: fee,
      discountCode,
      discountAmount,
      customerId: req.customerId,
      total,
      items: { create: orderItems },
    },
  });

  let init;
  try {
    init = await paystack("/transaction/initialize", {
      method: "POST",
      body: JSON.stringify({
        email: customer.customerEmail,
        amount: total * 100, // Paystack counts in kobo
        currency: "NGN",
        reference,
        callback_url: `${CLIENT_URL}/order/complete`,
      }),
    });
  } catch (err) {
    console.error("Paystack unreachable:", err.message);
  }

  if (!init?.status || !init?.data?.authorization_url) {
    await prisma.order.delete({ where: { id: order.id } });
    console.error("Paystack initialize failed:", init?.message);
    return res
      .status(502)
      .json({ message: "We could not start the payment. Please try again." });
  }
  res
    .status(201)
    .json({ authorizationUrl: init.data.authorization_url, reference });
});

// Paystack calls this itself after a payment, even if the customer closed the page.
// It only works once the server is online (not on localhost).
router.post("/webhook", async (req, res) => {
  const secret = process.env.PAYSTACK_SECRET_KEY;
  const signature = req.headers["x-paystack-signature"];
  if (!secret || !signature || !req.rawBody) return res.sendStatus(400);

  const expected = crypto
    .createHmac("sha512", secret)
    .update(req.rawBody)
    .digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(String(signature));
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b))
    return res.sendStatus(401);

  if (req.body?.event === "charge.success" && req.body?.data?.reference) {
    await settleOrder(req.body.data.reference);
  }
  res.sendStatus(200);
});

// Customer comes back from Paystack. Returns no personal details.
router.get("/verify/:reference", verifyLimiter, async (req, res) => {
  if (!process.env.PAYSTACK_SECRET_KEY)
    return res.status(503).json({ message: "Payments are not set up yet" });
  const order = await settleOrder(req.params.reference);
  if (!order) return res.status(404).json({ message: "Order not found" });
  res.json({
    reference: order.reference,
    status: order.status,
    total: order.total,
    discountAmount: order.discountAmount,
    deliveryFee: order.deliveryFee,
    deliveryMethod: order.deliveryMethod,
    items: order.items.map((i) => ({
      productName: i.productName,
      size: i.size,
      color: i.color,
      quantity: i.quantity,
    })),
  });
});

// Seller: orders that contain her products (unpaid ones are hidden)
const mine = (sellerId) => ({
  items: { some: { variant: { product: { sellerId } } } },
});

router.get("/", requireAuth, async (req, res) => {
  const orders = await prisma.order.findMany({
    where: { ...mine(req.sellerId), status: { not: "PENDING" } },
    include: { items: true },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  res.json(orders);
});

const SELLER_STATUSES = ["PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"];

router.patch("/:id", requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  const status = req.body?.status;
  if (!Number.isInteger(id) || id <= 0 || !SELLER_STATUSES.includes(status)) {
    return res.status(400).json({ message: "Invalid request" });
  }
  const order = await prisma.order.findFirst({
    where: { id, ...mine(req.sellerId), status: { not: "PENDING" } },
  });
  if (!order) return res.status(404).json({ message: "Order not found" });
  const updated = await prisma.order.update({
    where: { id },
    data: { status },
    include: { items: true },
  });
  // Let the customer know, if they said yes to notifications. Never blocks her update.
  notifyOrderStatus(updated).catch((err) =>
    console.error("Customer alert failed:", err.message),
  );
  res.json(updated);
});

export default router;
