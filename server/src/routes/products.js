import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

const makeSlug = (name) =>
  name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") +
  "-" +
  Math.random().toString(36).slice(2, 6);

// Seller creates a product
router.post("/", requireAuth, async (req, res) => {
  try {
    const { name, description, price, images = [], variants = [] } = req.body;
    if (!name || !price || variants.length === 0) {
      return res.status(400).json({
        message: "Name, price and at least one size/color are required",
      });
    }
    const product = await prisma.product.create({
      data: {
        name,
        description,
        price: Number(price),
        images,
        slug: makeSlug(name),
        sellerId: req.sellerId,
        variants: {
          create: variants.map((v) => ({
            size: v.size,
            color: v.color,
            stock: Number(v.stock) || 0,
          })),
        },
      },
      include: { variants: true },
    });
    res.status(201).json(product);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Could not create product" });
  }
});

// Seller sees her own products
router.get("/", requireAuth, async (req, res) => {
  const products = await prisma.product.findMany({
    where: { sellerId: req.sellerId },
    include: { variants: true },
    orderBy: { createdAt: "desc" },
  });
  res.json(products);
});

// Public product page data (the Instagram link)
router.get("/public/:slug", async (req, res) => {
  const product = await prisma.product.findFirst({
    where: { slug: req.params.slug, isActive: true },
    include: { variants: true },
  });
  if (!product) return res.status(404).json({ message: "Product not found" });
  const soldOut = product.variants.every((v) => v.stock <= 0);
  res.json({ ...product, soldOut });
});

export default router;
