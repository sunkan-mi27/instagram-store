import { Router } from "express";
import crypto from "node:crypto";
import { prisma } from "../lib/prisma.js";
import { requireAuth } from "../middleware/auth.js";
import {
  createProductSchema,
  updateProductSchema,
  firstError,
} from "../lib/validate.js";

const router = Router();

function makeSlug(name) {
  const base =
    name
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "") // remove accents, so "Aṣọ" becomes "Aso"
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .slice(0, 40)
      .replace(/^-+|-+$/g, "") || "item";
  return `${base}-${crypto.randomBytes(3).toString("hex")}`;
}

const parseId = (value) => {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
};

// Seller adds a product
router.post("/", requireAuth, async (req, res) => {
  const parsed = createProductSchema.safeParse(req.body);
  if (!parsed.success)
    return res.status(400).json({ message: firstError(parsed.error) });
  const { variants, ...fields } = parsed.data;

  const product = await prisma.product.create({
    data: {
      ...fields,
      slug: makeSlug(fields.name),
      sellerId: req.sellerId,
      variants: { create: variants },
    },
    include: { variants: true },
  });
  res.status(201).json(product);
});

// Seller sees her own products
router.get("/", requireAuth, async (req, res) => {
  const products = await prisma.product.findMany({
    where: { sellerId: req.sellerId },
    include: { variants: { orderBy: { id: "asc" } } },
    orderBy: { createdAt: "desc" },
  });
  res.json(products);
});

// Public product page data (the Instagram link). Only safe fields go out.
// Everything customers can browse (no stock numbers or private details)
router.get("/public", async (req, res) => {
  const products = await prisma.product.findMany({
    where: { isActive: true },
    orderBy: { createdAt: "desc" },
    take: 100,
    select: {
      slug: true,
      name: true,
      price: true,
      category: true,
      images: true,
      variants: { select: { stock: true } },
    },
  });
  res.set("Cache-Control", "public, max-age=30");
  res.json(
    products.map(({ variants, images, ...p }) => ({
      ...p,
      images: images.slice(0, 1),
      soldOut: variants.every((v) => v.stock <= 0),
    })),
  );
});

// Fresh price and stock for what is in a customer's bag (ids like ?ids=4,9,12)
router.get("/cart-items", async (req, res) => {
  const ids = String(req.query.ids || "")
    .split(",")
    .map(Number)
    .filter((n) => Number.isInteger(n) && n > 0)
    .slice(0, 20);
  if (ids.length === 0) return res.json([]);

  const variants = await prisma.variant.findMany({
    where: { id: { in: ids } },
    select: {
      id: true,
      size: true,
      color: true,
      stock: true,
      product: {
        select: {
          slug: true,
          name: true,
          price: true,
          images: true,
          colorImages: true,
          isActive: true,
        },
      },
    },
  });
  res.json(
    variants
      .filter((v) => v.product.isActive)
      .map((v) => ({
        variantId: v.id,
        slug: v.product.slug,
        name: v.product.name,
        price: v.product.price,
        size: v.size,
        color: v.color,
        stock: v.stock,
        image:
          v.product.colorImages?.[v.color.toLowerCase()] ||
          v.product.images[0] ||
          null,
      })),
  );
});

router.get("/public/:slug", async (req, res) => {
  const product = await prisma.product.findFirst({
    where: { slug: req.params.slug, isActive: true },
    select: {
      slug: true,
      name: true,
      description: true,
      price: true,
      category: true,
      video: true,
      images: true,
      colorImages: true,
      variants: {
        select: { id: true, size: true, color: true, stock: true },
        orderBy: { id: "asc" },
      },
    },
  });
  if (!product) return res.status(404).json({ message: "Product not found" });
  res.json({
    ...product,
    soldOut: product.variants.every((v) => v.stock <= 0),
  });
});

// Seller opens one of her products (for the edit page)
router.get("/:id", requireAuth, async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ message: "Bad product id" });

  const product = await prisma.product.findFirst({
    where: { id, sellerId: req.sellerId },
    include: { variants: { orderBy: { id: "asc" } } },
  });
  if (!product) return res.status(404).json({ message: "Product not found" });
  res.json(product);
});

// Seller edits a product: price, stock, photos, hide or show
// Delete a product. If customers have already ordered it, we hide it instead so her order records stay complete.
router.delete("/:id", requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0)
    return res.status(400).json({ message: "Invalid id" });

  const product = await prisma.product.findFirst({
    where: { id, sellerId: req.sellerId },
    include: { variants: { select: { id: true } } },
  });
  if (!product) return res.status(404).json({ message: "Product not found" });
  const variantIds = product.variants.map((v) => v.id);

  const result = await prisma.$transaction(async (tx) => {
    // Checkouts nobody finished (over an hour old) should not stop a delete
    const stale = await tx.order.findMany({
      where: {
        status: "PENDING",
        createdAt: { lt: new Date(Date.now() - 3600000) },
        items: { some: { variantId: { in: variantIds } } },
      },
      select: { id: true },
    });
    const staleIds = stale.map((o) => o.id);
    if (staleIds.length > 0) {
      await tx.orderItem.deleteMany({ where: { orderId: { in: staleIds } } });
      await tx.order.deleteMany({ where: { id: { in: staleIds } } });
    }

    const used = await tx.orderItem.count({
      where: { variantId: { in: variantIds } },
    });
    if (used > 0) {
      await tx.product.update({ where: { id }, data: { isActive: false } });
      return "archived";
    }
    await tx.product.delete({ where: { id } });
    return "deleted";
  });
  res.json({ result });
});

router.patch("/:id", requireAuth, async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ message: "Bad product id" });

  const parsed = updateProductSchema.safeParse(req.body);
  if (!parsed.success)
    return res.status(400).json({ message: firstError(parsed.error) });
  const { variants = [], ...fields } = parsed.data;

  // sellerId in this query is what stops one seller editing another seller's product
  const product = await prisma.product.findFirst({
    where: { id, sellerId: req.sellerId },
    include: { variants: true },
  });
  if (!product) return res.status(404).json({ message: "Product not found" });

  const ownVariantIds = new Set(product.variants.map((v) => v.id));
  if (variants.some((v) => v.id && !ownVariantIds.has(v.id))) {
    return res
      .status(400)
      .json({ message: "One of those rows doesn't belong to this product" });
  }

  try {
    await prisma.$transaction([
      prisma.product.update({ where: { id }, data: fields }),
      ...variants.map(({ id: variantId, ...data }) =>
        variantId
          ? prisma.variant.update({ where: { id: variantId }, data })
          : prisma.variant.create({ data: { ...data, productId: id } }),
      ),
    ]);
  } catch (err) {
    if (err.code === "P2002") {
      return res.status(409).json({
        message:
          "Two rows have the same size and color. Combine them into one row.",
      });
    }
    throw err;
  }

  const updated = await prisma.product.findFirst({
    where: { id },
    include: { variants: { orderBy: { id: "asc" } } },
  });
  res.json(updated);
});

export default router;
