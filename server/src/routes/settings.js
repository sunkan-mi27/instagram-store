import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { requireAuth } from "../middleware/auth.js";
import {
  deliverySettingsSchema,
  sizeGuideSchema,
  firstError,
} from "../lib/validate.js";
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
