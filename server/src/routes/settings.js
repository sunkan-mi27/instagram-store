import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { requireAuth } from "../middleware/auth.js";
import { deliverySettingsSchema, firstError } from "../lib/validate.js";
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

export default router;
