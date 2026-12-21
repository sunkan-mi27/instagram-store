import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { requireAuth } from "../middleware/auth.js";
import { pushToSellers } from "../lib/notify.js";

const router = Router();

const subscribeSchema = z.object({
  endpoint: z.string().url().max(1000).startsWith("https://"),
  keys: z.object({
    p256dh: z.string().min(10).max(300),
    auth: z.string().min(10).max(300),
  }),
});

// The browser needs this public key to set up alerts
router.get("/key", (req, res) => {
  res.json({ key: process.env.VAPID_PUBLIC_KEY || null });
});

router.post("/subscribe", requireAuth, async (req, res) => {
  const parsed = subscribeSchema.safeParse(req.body);
  if (!parsed.success)
    return res.status(400).json({ message: "Invalid request" });
  const { endpoint, keys } = parsed.data;
  await prisma.pushSubscription.upsert({
    where: { endpoint },
    update: { p256dh: keys.p256dh, auth: keys.auth, sellerId: req.sellerId },
    create: {
      endpoint,
      p256dh: keys.p256dh,
      auth: keys.auth,
      sellerId: req.sellerId,
    },
  });
  res.status(201).json({ ok: true });
});

router.post("/unsubscribe", requireAuth, async (req, res) => {
  const endpoint =
    typeof req.body?.endpoint === "string" ? req.body.endpoint : "";
  await prisma.pushSubscription.deleteMany({
    where: { endpoint, sellerId: req.sellerId },
  });
  res.json({ ok: true });
});

router.post("/test", requireAuth, async (req, res) => {
  const sent = await pushToSellers([req.sellerId], {
    title: "Order alerts are on",
    body: "You will see new orders here.",
    url: "/seller/orders",
  });
  res.json({ sent });
});

export default router;
