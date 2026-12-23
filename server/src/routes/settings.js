import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { requireAuth } from "../middleware/auth.js";
import {
  announcementSchema,
  checkoutSettingsSchema,
  deliverySettingsSchema,
  sizeGuideSchema,
  firstError,
} from "../lib/validate.js";
import { loadCheckout } from "../lib/checkoutSettings.js";
import { loadDelivery } from "../lib/deliveryStore.js";

const router = Router();

// Customers need the fees to see their total
router.get("/delivery", async (req, res) => {
  res.set("Cache-Control", "public, max-age=30");
  res.json(await loadDelivery());
});

router.put("/delivery", requireAuth, async (req, res) => {
  const parsed = deliverySettingsSchema.safeParse(req.body);
  if (!parsed.success)
    return res.status(400).json({ message: firstError(parsed.error) });
  await prisma.setting.upsert({
    where: { key: "delivery" },
    update: { value: parsed.data },
    create: { key: "delivery", value: parsed.data },
  });
  res.json(await loadDelivery());
});

// Must customers have an account to check out?
router.get("/checkout", async (req, res) => {
  res.set("Cache-Control", "public, max-age=30");
  res.json(await loadCheckout());
});

router.put("/checkout", requireAuth, async (req, res) => {
  const parsed = checkoutSettingsSchema.safeParse(req.body);
  if (!parsed.success)
    return res.status(400).json({ message: firstError(parsed.error) });
  await prisma.setting.upsert({
    where: { key: "checkout" },
    update: { value: parsed.data },
    create: { key: "checkout", value: parsed.data },
  });
  res.json(parsed.data);
});

// The thin bar at the top of every customer page (empty text hides it)
const DEFAULT_BAR = "Effortless outfits, so you have nothing to worry about";
router.get("/announcement", async (req, res) => {
  const row = await prisma.setting.findUnique({
    where: { key: "announcement" },
  });
  res.set("Cache-Control", "public, max-age=30");
  res.json({
    text: typeof row?.value?.text === "string" ? row.value.text : DEFAULT_BAR,
  });
});

router.put("/announcement", requireAuth, async (req, res) => {
  const parsed = announcementSchema.safeParse(req.body);
  if (!parsed.success)
    return res.status(400).json({ message: firstError(parsed.error) });
  await prisma.setting.upsert({
    where: { key: "announcement" },
    update: { value: parsed.data },
    create: { key: "announcement", value: parsed.data },
  });
  res.json(parsed.data);
});

// Size chart shown on product pages
router.get("/size-guide", async (req, res) => {
  const row = await prisma.setting.findUnique({ where: { key: "sizeGuide" } });
  res.set("Cache-Control", "public, max-age=30");
  res.json({
    text: typeof row?.value?.text === "string" ? row.value.text : "",
  });
});

router.put("/size-guide", requireAuth, async (req, res) => {
  const parsed = sizeGuideSchema.safeParse(req.body);
  if (!parsed.success)
    return res.status(400).json({ message: firstError(parsed.error) });
  await prisma.setting.upsert({
    where: { key: "sizeGuide" },
    update: { value: parsed.data },
    create: { key: "sizeGuide", value: parsed.data },
  });
  res.json(parsed.data);
});

export default router;
