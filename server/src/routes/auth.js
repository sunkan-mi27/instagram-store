import { Router } from "express";
import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import rateLimit from "express-rate-limit";
import { prisma } from "../lib/prisma.js";
import { requireAuth } from "../middleware/auth.js";
import { registerSchema, loginSchema, firstError } from "../lib/validate.js";

const router = Router();

const signToken = (seller) =>
  jwt.sign({ id: seller.id }, process.env.JWT_SECRET, { expiresIn: "7d", algorithm: "HS256" });

// Only FAILED logins count, so a real login is never blocked
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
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
  message: { message: "Too many attempts. Try again later." },
});

// Used so a wrong email takes the same time as a wrong password
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 10);

// Registration is closed unless REGISTER_CODE is set in .env and the caller knows it
function codeIsValid(code) {
  const secret = process.env.REGISTER_CODE;
  if (!secret || typeof code !== "string") return false;
  const a = Buffer.from(code);
  const b = Buffer.from(secret);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

router.post("/register", registerLimiter, async (req, res) => {
  if (!codeIsValid(req.body?.code)) {
    return res.status(403).json({ message: "Registration is closed" });
  }
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: firstError(parsed.error) });
  const { name, email, password } = parsed.data;

  const exists = await prisma.seller.findUnique({ where: { email } });
  if (exists) return res.status(409).json({ message: "Email already registered" });

  const hashed = await bcrypt.hash(password, 10);
  const seller = await prisma.seller.create({ data: { name, email, password: hashed } });
  res.status(201).json({ token: signToken(seller), seller: { id: seller.id, name, email } });
});

router.post("/login", loginLimiter, async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Enter your email and password" });
  const { email, password } = parsed.data;

  const seller = await prisma.seller.findUnique({ where: { email } });
  const passwordOk = await bcrypt.compare(password, seller ? seller.password : DUMMY_HASH);
  if (!seller || !passwordOk) {
    return res.status(401).json({ message: "Wrong email or password" });
  }
  res.json({
    token: signToken(seller),
    seller: { id: seller.id, name: seller.name, email: seller.email },
  });
});

router.get("/me", requireAuth, async (req, res) => {
  const seller = await prisma.seller.findUnique({
    where: { id: req.sellerId },
    select: { id: true, name: true, email: true },
  });
  res.json(seller);
});

export default router;
