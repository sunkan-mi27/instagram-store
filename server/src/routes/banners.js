import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { requireAuth } from "../middleware/auth.js";
import { bannerSchema, firstError } from "../lib/validate.js";

const router = Router();

// The home page: only the live ones, newest first
router.get("/", async (req, res) => {
  const banners = await prisma.banner.findMany({
    where: { isActive: true },
    orderBy: { createdAt: "desc" },
    take: 6,
    select: {
      id: true,
      title: true,
      subtitle: true,
      buttonText: true,
      link: true,
      image: true,
    },
  });
  res.set("Cache-Control", "public, max-age=30");
  res.json(banners);
});

router.get("/all", requireAuth, async (req, res) => {
  res.json(
    await prisma.banner.findMany({ orderBy: { createdAt: "desc" }, take: 100 }),
  );
});

router.post("/", requireAuth, async (req, res) => {
  const parsed = bannerSchema.safeParse(req.body);
  if (!parsed.success)
    return res.status(400).json({ message: firstError(parsed.error) });
  res.status(201).json(await prisma.banner.create({ data: parsed.data }));
});

router.patch("/:id", requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || typeof req.body?.isActive !== "boolean") {
    return res.status(400).json({ message: "Invalid request" });
  }
  try {
    res.json(
      await prisma.banner.update({
        where: { id },
        data: { isActive: req.body.isActive },
      }),
    );
  } catch {
    res.status(404).json({ message: "Banner not found" });
  }
});

router.delete("/:id", requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id))
    return res.status(400).json({ message: "Invalid request" });
  await prisma.banner.deleteMany({ where: { id } });
  res.json({ ok: true });
});

export default router;
