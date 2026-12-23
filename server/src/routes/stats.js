import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { requireAuth } from "../middleware/auth.js";
import { lagosMidnight } from "../lib/time.js";

const router = Router();
const DAY = 86400000;

// Sales numbers for her dashboard. Money counts once a customer has paid (cancelled orders are left out).
router.get("/", requireAuth, async (req, res) => {
  const mine = {
    items: { some: { variant: { product: { sellerId: req.sellerId } } } },
  };
  const counted = { status: { notIn: ["PENDING", "CANCELLED"] } };
  const today = lagosMidnight();
  const since7 = new Date(today.getTime() - 6 * DAY);
  const since30 = new Date(today.getTime() - 29 * DAY);

  const [recent, all, toPack] = await Promise.all([
    prisma.order.findMany({
      where: { ...mine, ...counted, createdAt: { gte: since30 } },
      include: { items: true },
      take: 5000,
    }),
    prisma.order.aggregate({
      where: { ...mine, ...counted },
      _sum: { total: true },
      _count: true,
    }),
    prisma.order.count({ where: { ...mine, status: "PAID" } }),
  ]);

  const sum = (list) => ({
    revenue: list.reduce((n, o) => n + o.total, 0),
    orders: list.length,
  });
  const sold = new Map();
  for (const o of recent) {
    for (const i of o.items) {
      const cur = sold.get(i.productName) || {
        name: i.productName,
        quantity: 0,
        revenue: 0,
      };
      cur.quantity += i.quantity;
      cur.revenue += i.unitPrice * i.quantity;
      sold.set(i.productName, cur);
    }
  }

  res.json({
    today: sum(recent.filter((o) => o.createdAt >= today)),
    week: sum(recent.filter((o) => o.createdAt >= since7)),
    month: sum(recent),
    all: { revenue: all._sum.total ?? 0, orders: all._count },
    toPack,
    bestSellers: [...sold.values()]
      .sort((a, b) => b.quantity - a.quantity || b.revenue - a.revenue)
      .slice(0, 5),
  });
});

export default router;
