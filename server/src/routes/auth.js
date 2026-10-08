import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { prisma } from "../lib/prisma.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

const signToken = (seller) =>
  jwt.sign({ id: seller.id }, process.env.JWT_SECRET, { expiresIn: "7d" });

router.post("/register", async (req, res) => {
  try {
    const { name, password } = req.body;
    const email = req.body.email?.toLowerCase().trim();
    if (!name || !email || !password) {
      return res
        .status(400)
        .json({ message: "Name, email and password are required" });
    }
    if (password.length < 6) {
      return res
        .status(400)
        .json({ message: "Password must be at least 6 characters" });
    }
    const exists = await prisma.seller.findUnique({ where: { email } });
    if (exists)
      return res.status(409).json({ message: "Email already registered" });

    const hashed = await bcrypt.hash(password, 10);
    const seller = await prisma.seller.create({
      data: { name, email, password: hashed },
    });
    res
      .status(201)
      .json({
        token: signToken(seller),
        seller: { id: seller.id, name, email },
      });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Something went wrong" });
  }
});

router.post("/login", async (req, res) => {
  try {
    const { password } = req.body;
    const email = req.body.email?.toLowerCase().trim();
    const seller = await prisma.seller.findUnique({ where: { email } });
    if (!seller || !(await bcrypt.compare(password, seller.password))) {
      return res.status(401).json({ message: "Wrong email or password" });
    }
    res.json({
      token: signToken(seller),
      seller: { id: seller.id, name: seller.name, email },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Something went wrong" });
  }
});

router.get("/me", requireAuth, async (req, res) => {
  const seller = await prisma.seller.findUnique({
    where: { id: req.sellerId },
    select: { id: true, name: true, email: true },
  });
  res.json(seller);
});

export default router;
