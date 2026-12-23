import { Router } from "express";
import rateLimit from "express-rate-limit";
import { prisma } from "../lib/prisma.js";
import { requireAuth } from "../middleware/auth.js";
import { discountSchema, firstError } from "../lib/validate.js";
import { evaluateDiscount } from "../lib/discount.js";

const router = Router();

const checkLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many tries. Please wait a few minutes." },
});

// Customers: "does this code work for my bag?" (the real check happens again when they pay)
router.post("/check", checkLimiter, async (req, res) => {
  const code =
    typeof req.body?.code === "string"
      ? req.body.code.trim().toUpperCase()
      : "";
  const subtotal = Number(req.body?.subtotal);
  if (!code || !Number.isInteger(subtotal) || subtotal < 0) {
    return res
      .status(400)
      .json({ valid: false, message: "Enter a discount code" });
  }
  const d = await prisma.discount.findUnique({ where: { code } });
  const r = evaluateDiscount(d, subtotal);
  res.json(
    r.ok
      ? { valid: true, code: d.code, amount: r.amount }
      : { valid: false, message: r.message },
  );
});

router.get("/", requireAuth, async (req, res) => {
  res.json(
    await prisma.discount.findMany({
      orderBy: { createdAt: "desc" },
      take: 200,
    }),
  );
});

router.post("/", requireAuth, async (req, res) => {
  const parsed = discountSchema.safeParse(req.body);
  if (!parsed.success)
    return res.status(400).json({ message: firstError(parsed.error) });
  const { expiresAt, ...rest } = parsed.data;
  try {
    const created = await prisma.discount.create({
      data: {
        ...rest,
        expiresAt: expiresAt ? new Date(`${expiresAt}T23:59:59+01:00`) : null,
      },
    });
    res.status(201).json(created);
  } catch (err) {
    if (err.code === "P2002")
      return res
        .status(409)
        .json({ message: "You already have a code with that name" });
    throw err;
  }
});

router.patch("/:id", requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || typeof req.body?.isActive !== "boolean") {
    return res.status(400).json({ message: "Invalid request" });
  }
  try {
    res.json(
      await prisma.discount.update({
        where: { id },
        data: { isActive: req.body.isActive },
      }),
    );
  } catch {
    res.status(404).json({ message: "Code not found" });
  }
});

router.delete("/:id", requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id))
    return res.status(400).json({ message: "Invalid request" });
  await prisma.discount.deleteMany({ where: { id } });
  res.json({ ok: true });
});

export default router;
