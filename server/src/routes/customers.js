import { Router } from "express";
import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import rateLimit from "express-rate-limit";
import { prisma } from "../lib/prisma.js";
import { requireAuth } from "../middleware/auth.js";
import { requireCustomer, signCustomer } from "../lib/customerAuth.js";
import {
  customerRegisterSchema,
  customerLoginSchema,
  passwordChangeSchema,
  firstError,
} from "../lib/validate.js";

const router = Router();

// Only FAILED logins count, so a real customer is never blocked
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 15,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many attempts. Try again in 15 minutes." },
});
const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: "Too many sign-ups from this connection. Try again later.",
  },
});

const publicCustomer = (c) => ({
  id: c.id,
  name: c.name,
  email: c.email,
  phone: c.phone,
});
// Used so "no such email" takes as long as "wrong password"
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 10);

router.post("/register", registerLimiter, async (req, res) => {
  const parsed = customerRegisterSchema.safeParse(req.body);
  if (!parsed.success)
    return res.status(400).json({ message: firstError(parsed.error) });
  const { password, ...data } = parsed.data;
  try {
    const customer = await prisma.customer.create({
      data: { ...data, passwordHash: await bcrypt.hash(password, 10) },
    });
    res.status(201).json({
      token: signCustomer(customer.id),
      customer: publicCustomer(customer),
    });
  } catch (err) {
    if (err.code === "P2002") {
      return res.status(409).json({
        message: "An account with that email already exists. Try logging in.",
      });
    }
    throw err;
  }
});

router.post("/login", loginLimiter, async (req, res) => {
  const parsed = customerLoginSchema.safeParse(req.body);
  if (!parsed.success)
    return res.status(400).json({ message: firstError(parsed.error) });
  const customer = await prisma.customer.findUnique({
    where: { email: parsed.data.email },
  });
  const ok = await bcrypt.compare(
    parsed.data.password,
    customer?.passwordHash ?? DUMMY_HASH,
  );
  if (!customer || !ok)
    return res.status(401).json({ message: "Wrong email or password" });
  res.json({
    token: signCustomer(customer.id),
    customer: publicCustomer(customer),
  });
});

router.get("/me", requireCustomer, async (req, res) => {
  const customer = await prisma.customer.findUnique({
    where: { id: req.customerId },
  });
  if (!customer) return res.status(404).json({ message: "Account not found" });
  res.json(publicCustomer(customer));
});

// Their own paid orders
router.get("/orders", requireCustomer, async (req, res) => {
  const orders = await prisma.order.findMany({
    where: { customerId: req.customerId, status: { not: "PENDING" } },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: {
      reference: true,
      status: true,
      total: true,
      deliveryMethod: true,
      deliveryFee: true,
      discountAmount: true,
      createdAt: true,
      items: {
        select: {
          productName: true,
          size: true,
          color: true,
          quantity: true,
          unitPrice: true,
        },
      },
    },
  });
  res.json(orders);
});

router.post("/password", requireCustomer, async (req, res) => {
  const parsed = passwordChangeSchema.safeParse(req.body);
  if (!parsed.success)
    return res.status(400).json({ message: firstError(parsed.error) });
  const customer = await prisma.customer.findUnique({
    where: { id: req.customerId },
  });
  if (
    !customer ||
    !(await bcrypt.compare(parsed.data.current, customer.passwordHash))
  ) {
    return res
      .status(400)
      .json({ message: "Your current password is not right" });
  }
  await prisma.customer.update({
    where: { id: customer.id },
    data: { passwordHash: await bcrypt.hash(parsed.data.next, 10) },
  });
  res.json({ ok: true });
});

/* ---- Seller tools ---- */
router.get("/admin/list", requireAuth, async (req, res) => {
  res.json(
    await prisma.customer.findMany({
      orderBy: { createdAt: "desc" },
      take: 500,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        createdAt: true,
      },
    }),
  );
});

// Until email sending is set up, forgotten passwords are fixed through her: she gets a
// temporary password to send the customer on WhatsApp, and they change it after logging in.
router.post("/admin/:id/reset", requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id))
    return res.status(400).json({ message: "Invalid request" });
  const temp = crypto.randomBytes(6).toString("base64url").slice(0, 10);
  try {
    await prisma.customer.update({
      where: { id },
      data: { passwordHash: await bcrypt.hash(temp, 10) },
    });
    res.json({ password: temp });
  } catch {
    res.status(404).json({ message: "Customer not found" });
  }
});

export default router;
