import { Router } from "express";
import rateLimit from "express-rate-limit";
import { prisma } from "../lib/prisma.js";
import { requireAuth } from "../middleware/auth.js";
import { optionalCustomer } from "../lib/customerAuth.js";
import { pushToCustomers } from "../lib/notify.js";
import {
  broadcastSchema,
  customerPushSchema,
  firstError,
} from "../lib/validate.js";

const router = Router();

const subscribeLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many tries. Please wait a while." },
});

// A customer says yes to notifications on this phone. Works for guests too.
router.post(
  "/subscribe",
  subscribeLimiter,
  optionalCustomer,
  async (req, res) => {
    const parsed = customerPushSchema.safeParse(req.body);
    if (!parsed.success)
      return res.status(400).json({ message: "Invalid request" });
    const { endpoint, keys, orderReference } = parsed.data;

    await prisma.customerPush.upsert({
      where: { endpoint },
      update: {
        p256dh: keys.p256dh,
        auth: keys.auth,
        ...(req.customerId ? { customerId: req.customerId } : {}),
      },
      create: {
        endpoint,
        p256dh: keys.p256dh,
        auth: keys.auth,
        customerId: req.customerId,
      },
    });
    // Tie this phone to the order so shipping updates reach it
    if (orderReference) {
      await prisma.order.updateMany({
        where: { reference: orderReference, pushEndpoint: null },
        data: { pushEndpoint: endpoint },
      });
    }
    res.status(201).json({ ok: true });
  },
);

router.post("/unsubscribe", subscribeLimiter, async (req, res) => {
  const endpoint =
    typeof req.body?.endpoint === "string" ? req.body.endpoint : "";
  await prisma.customerPush.deleteMany({ where: { endpoint } });
  res.json({ ok: true });
});

// Seller: send a message to every customer who said yes
router.post("/broadcast", requireAuth, async (req, res) => {
  const parsed = broadcastSchema.safeParse(req.body);
  if (!parsed.success)
    return res.status(400).json({ message: firstError(parsed.error) });
  const total = await prisma.customerPush.count();
  const sent = await pushToCustomers(
    {},
    { ...parsed.data, url: parsed.data.url || "/" },
  );
  res.json({ sent, total });
});

router.get("/count", requireAuth, async (req, res) => {
  res.json({ count: await prisma.customerPush.count() });
});

export default router;
